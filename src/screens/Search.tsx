import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { searchCatalog } from '../catalog';
import { Cover } from '../components/Cover';
import { Stars } from '../components/Stars';
import { useStore } from '../store';
import { C } from '../theme';
import { MusicItem } from '../types';

export function Search({ openItem }: { openItem: (id: string) => void }) {
  const { catalog, ratings, me, remember } = useStore();
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<'album' | 'track'>('album');
  const [remote, setRemote] = useState<MusicItem[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState('');

  const needle = q.trim();
  // 이미 평가된 음반(앱 DB)에서 먼저 찾기: 한글 별칭, 작곡가, 오케스트라 포함
  const local = catalog.filter((i) => i.kind === kind && !!needle &&
    [i.title, i.artist, i.album, i.genre, i.classical?.composer, i.classical?.work, i.classical?.orchestra, i.classical?.conductor]
      .some((f) => f?.toLowerCase().includes(needle.toLowerCase())));

  useEffect(() => {
    if (needle.length < 2) { setRemote(null); setNote(''); return; }
    let alive = true;
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const { items, failed } = await searchCatalog(needle, kind);
        if (!alive) return;
        remember(items);
        setRemote(items);
        setNote(failed.length === 2 ? '음반 검색 서버에 연결하지 못했어요' : failed.length ? `${failed.join(', ')} 연결 실패, 나머지 결과만 보여드려요` : '');
      } finally { if (alive) setLoading(false); }
    }, 450);
    return () => { alive = false; clearTimeout(t); };
  }, [needle, kind]);

  const merged = [...local, ...(remote ?? []).filter((r) => !local.some((l) => l.id === r.id))];

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ padding: 16, paddingBottom: 8 }}>
        <TextInput value={q} onChangeText={setQ} placeholder="앨범, 곡, 아티스트, 작곡가 검색" placeholderTextColor="#999"
          style={styles.input} autoCorrect={false} />
        <View style={styles.chips}>
          {(['album', 'track'] as const).map((k) => (
            <Pressable key={k} onPress={() => setKind(k)} style={[styles.chip, kind === k && styles.chipOn]}>
              <Text style={[styles.chipText, kind === k && { color: '#fff' }]}>{k === 'album' ? '앨범' : '곡'}</Text>
            </Pressable>
          ))}
          {loading && <ActivityIndicator style={{ marginLeft: 8 }} />}
        </View>
        {!!note && <Text style={styles.note}>{note}</Text>}
      </View>
      <FlatList data={merged} keyExtractor={(i) => i.id} contentContainerStyle={{ paddingHorizontal: 16 }}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<Text style={styles.sub}>{needle.length < 2 ? '두 글자 이상 입력해 보세요. 예: 빈필 베토벤, Kind of Blue, 에픽하이' : loading ? '' : '검색 결과가 없어요'}</Text>}
        renderItem={({ item }) => {
          const mine = ratings.find((r) => r.itemId === item.id && r.userId === me?.id);
          return (
            <Pressable style={styles.row} onPress={() => openItem(item.id)}>
              <Cover item={item} size={56} />
              <View style={{ flex: 1 }}>
                <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
                <Text style={styles.sub} numberOfLines={1}>
                  {item.classical ? item.classical.composer : item.artist}{item.year ? ` · ${item.year}` : ''}{item.album ? ` · ${item.album}` : ''}
                </Text>
              </View>
              {mine ? <Stars value={mine.score} size={12} /> : <Text style={styles.rate}>평가하기</Text>}
            </Pressable>
          );
        }} />
    </View>
  );
}

const styles = StyleSheet.create({
  input: { backgroundColor: C.soft, borderRadius: 10, height: 44, paddingHorizontal: 14, fontSize: 16 },
  chips: { flexDirection: 'row', gap: 8, marginTop: 10, alignItems: 'center' },
  chip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, backgroundColor: C.soft },
  chipOn: { backgroundColor: C.text },
  chipText: { fontSize: 13, fontWeight: '600', color: C.text },
  note: { color: C.accent, fontSize: 12, marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: C.line },
  title: { fontSize: 15, fontWeight: '700', color: C.text },
  sub: { color: C.sub, fontSize: 12, marginTop: 2 },
  rate: { color: C.accent, fontSize: 12, fontWeight: '700' },
});
