import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChartData, fetchCharts } from '../charts';
import { average, useStore } from '../store';
import { C } from '../theme';
import { MusicItem } from '../types';
import { Cover } from './Cover';

/** 홈 상단: Apple Music 인기 차트(한국/미국, 곡/앨범) + 최근 신곡·신보 */
export function ChartSection({ openItem }: { openItem: (id: string) => void }) {
  const { remember, ratings } = useStore();
  const [data, setData] = useState<ChartData | null>(null);
  const [country, setCountry] = useState('kr');
  const [kind, setKind] = useState<'songs' | 'albums'>('songs');
  const [newKind, setNewKind] = useState<'albums' | 'songs'>('albums');

  useEffect(() => {
    fetchCharts().then((d) => {
      if (!d) return;
      setData(d);
      const all = [...Object.values(d.charts).flatMap((c) => [...c.songs, ...c.albums]), ...d.newReleases.albums, ...d.newReleases.songs];
      remember(all); // 눌렀을 때 상세 화면에서 찾을 수 있게
    });
  }, []);
  if (!data) return null;

  const chart = data.charts[country]?.[kind] ?? [];
  const fresh = data.newReleases[newKind];
  const open = (i: MusicItem) => openItem(i.id);
  const updated = new Date(data.updated);
  const ago = Math.max(0, Math.round((Date.now() - updated.getTime()) / 3600000));

  const Chip = ({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) => (
    <Pressable onPress={onPress} style={[styles.chip, on && styles.chipOn]}>
      <Text style={[styles.chipText, on && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );

  return (
    <View>
      <View style={styles.head}>
        <Text style={styles.h2}>지금 인기 차트</Text>
        <Text style={styles.src}>{data.source} · {ago < 1 ? '방금' : `${ago}시간 전`} 갱신</Text>
      </View>
      <View style={styles.chips}>
        {Object.entries(data.charts).map(([c, v]) => <Chip key={c} on={country === c} label={v.label} onPress={() => setCountry(c)} />)}
        <View style={{ width: 8 }} />
        <Chip on={kind === 'songs'} label="곡" onPress={() => setKind('songs')} />
        <Chip on={kind === 'albums'} label="앨범" onPress={() => setKind('albums')} />
      </View>

      {/* 3줄씩 묶어 옆으로 넘기는 차트 */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={300} decelerationRate="fast"
        contentContainerStyle={{ paddingHorizontal: 16, gap: 16 }}>
        {Array.from({ length: Math.ceil(Math.min(chart.length, 30) / 4) }, (_, col) => (
          <View key={col} style={{ width: 284, gap: 10 }}>
            {chart.slice(col * 4, col * 4 + 4).map((i, k) => {
              const { avg, count } = average(ratings, i.id);
              return (
                <Pressable key={i.id} style={styles.chartRow} onPress={() => open(i)}>
                  <Cover item={{ ...i, kind: 'album' }} size={52} />
                  <Text style={styles.rank}>{col * 4 + k + 1}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.title} numberOfLines={1}>{i.title}</Text>
                    <Text style={styles.sub} numberOfLines={1}>{i.artist}</Text>
                    {count > 0 && <Text style={styles.avg}>★ {avg.toFixed(1)} ({count})</Text>}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>

      <View style={[styles.head, { marginTop: 26 }]}>
        <Text style={styles.h2}>최근 나온 신곡·신보</Text>
      </View>
      <View style={styles.chips}>
        <Chip on={newKind === 'albums'} label="앨범" onPress={() => setNewKind('albums')} />
        <Chip on={newKind === 'songs'} label="곡" onPress={() => setNewKind('songs')} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
        {fresh.map((i) => (
          <Pressable key={i.id} style={{ width: 132 }} onPress={() => open(i)}>
            <Cover item={{ ...i, kind: 'album' }} size={132} />
            <Text style={styles.title} numberOfLines={1}>{i.title}</Text>
            <Text style={styles.sub} numberOfLines={1}>{i.artist}</Text>
            <Text style={styles.date}>{i.releaseDate?.slice(5).replace('-', '.')} 발매{i.genre ? ` · ${i.genre}` : ''}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: 16, marginTop: 20, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  h2: { fontSize: 19, fontWeight: '800', color: C.text },
  src: { fontSize: 11, color: C.sub },
  chips: { flexDirection: 'row', gap: 6, paddingHorizontal: 16, marginTop: 10, marginBottom: 12 },
  chip: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 16, backgroundColor: C.soft },
  chipOn: { backgroundColor: C.text },
  chipText: { fontSize: 12, fontWeight: '600', color: C.text },
  chartRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rank: { width: 22, fontSize: 16, fontWeight: '900', color: C.text, textAlign: 'center' },
  title: { fontSize: 14, fontWeight: '700', color: C.text, marginTop: 4 },
  sub: { fontSize: 12, color: C.sub },
  avg: { fontSize: 11, color: C.star, fontWeight: '700' },
  date: { fontSize: 11, color: C.accent, marginTop: 2 },
});
