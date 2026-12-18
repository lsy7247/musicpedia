import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Cover } from '../components/Cover';
import { RatingRow } from '../components/RatingRow';
import { Stars } from '../components/Stars';
import { useStore } from '../store';
import { C } from '../theme';

/** 내 아카이브(userId 없음) 또는 다른 사람 프로필(디깅) */
export function Profile({ userId, openItem, openUser }: { userId?: string; openItem: (id: string) => void; openUser: (id: string) => void }) {
  const { users, ratings, catalog, me, logout } = useStore();
  const user = users.find((u) => u.id === (userId ?? me?.id));
  if (!user) return null;
  const isMe = user.id === me?.id;
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [kind, setKind] = useState<'all' | 'album' | 'track'>('all');
  const [sort, setSort] = useState<'recent' | 'score'>('recent');

  const mine = ratings
    .filter((r) => r.userId === user.id)
    .filter((r) => kind === 'all' || catalog.find((i) => i.id === r.itemId)?.kind === kind)
    .sort((a, b) => (sort === 'recent' ? b.createdAt - a.createdAt : b.score - a.score));
  const all = ratings.filter((r) => r.userId === user.id);
  const avg = all.length ? all.reduce((a, r) => a + r.score, 0) / all.length : 0;
  const hist = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((s) => all.filter((r) => r.score === s).length);
  const maxH = Math.max(1, ...hist);

  const Chip = ({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) => (
    <Pressable onPress={onPress} style={[styles.chip, on && styles.chipOn]}>
      <Text style={[styles.chipText, on && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <View style={styles.head}>
        <View style={styles.avatar}><Text style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>{user.name[0]}</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.sub}>{user.bio ?? `@${user.handle}`}</Text>
        </View>
        {isMe && <Pressable onPress={logout}><Text style={styles.sub}>로그아웃</Text></Pressable>}
      </View>

      <View style={styles.stats}>
        <Stat n={String(all.length)} l="평가" />
        <Stat n={String(all.filter((r) => r.comment).length)} l="한줄평" />
        <Stat n={avg ? avg.toFixed(1) : '-'} l="평균 별점" />
      </View>

      <Text style={styles.h3}>별점 분포</Text>
      <View style={styles.hist}>
        {hist.map((h, i) => (
          <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
            <View style={{ width: '70%', height: 4 + (h / maxH) * 56, backgroundColor: h ? C.star : C.soft, borderRadius: 3 }} />
            <Text style={{ fontSize: 9, color: C.sub, marginTop: 3 }}>{(i + 1) / 2}</Text>
          </View>
        ))}
      </View>

      <View style={styles.filters}>
        <Chip on={kind === 'all'} label="전체" onPress={() => setKind('all')} />
        <Chip on={kind === 'album'} label="앨범" onPress={() => setKind('album')} />
        <Chip on={kind === 'track'} label="곡" onPress={() => setKind('track')} />
        <View style={{ flex: 1 }} />
        <Pressable onPress={() => setSort(sort === 'recent' ? 'score' : 'recent')}><Text style={styles.toggle}>{sort === 'recent' ? '최신순' : '별점순'}</Text></Pressable>
        <Pressable onPress={() => setView(view === 'grid' ? 'list' : 'grid')}><Text style={styles.toggle}>{view === 'grid' ? '▦' : '☰'}</Text></Pressable>
      </View>

      {mine.length === 0 && <Text style={[styles.sub, { marginTop: 20, textAlign: 'center' }]}>{isMe ? '아직 평가한 음악이 없어요. 검색에서 첫 별점을 남겨보세요!' : '아직 평가가 없어요'}</Text>}

      {view === 'grid' ? (
        <View style={styles.grid}>
          {mine.map((r) => {
            const item = catalog.find((i) => i.id === r.itemId)!;
            return (
              <Pressable key={r.id} style={styles.cell} onPress={() => openItem(item.id)}>
                <Cover item={item} size={104} />
                <Text numberOfLines={1} style={styles.cellTitle}>{item.title}</Text>
                <Stars value={r.score} size={11} />
              </Pressable>
            );
          })}
        </View>
      ) : (
        mine.map((r) => <RatingRow key={r.id} rating={r} showUser={false} onItem={openItem} onUser={openUser} />)
      )}
    </ScrollView>
  );
}

function Stat({ n, l }: { n: string; l: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={{ fontSize: 20, fontWeight: '900', color: C.text }}>{n}</Text>
      <Text style={{ fontSize: 12, color: C.sub }}>{l}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 20, fontWeight: '900', color: C.text },
  sub: { color: C.sub, fontSize: 13 },
  stats: { flexDirection: 'row', marginVertical: 18, paddingVertical: 14, backgroundColor: C.soft, borderRadius: 12 },
  h3: { fontSize: 15, fontWeight: '800', color: C.text },
  hist: { flexDirection: 'row', height: 80, marginTop: 8, alignItems: 'flex-end' },
  filters: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 18, marginBottom: 6 },
  chip: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 16, backgroundColor: C.soft },
  chipOn: { backgroundColor: C.text },
  chipText: { fontSize: 12, fontWeight: '600', color: C.text },
  toggle: { fontSize: 13, color: C.text, fontWeight: '700', paddingHorizontal: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 },
  cell: { width: 104 },
  cellTitle: { fontSize: 12, fontWeight: '600', marginTop: 4, marginBottom: 2, color: C.text },
});
