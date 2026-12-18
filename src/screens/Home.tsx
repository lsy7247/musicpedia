import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChartSection } from '../components/ChartSection';
import { Cover } from '../components/Cover';
import { RatingRow } from '../components/RatingRow';
import { average, useStore } from '../store';
import { C } from '../theme';
import { MusicItem } from '../types';

export function Home({ openItem, openUser }: { openItem: (id: string) => void; openUser: (id: string) => void }) {
  const { catalog, ratings } = useStore();
  const ranked = (kind: MusicItem['kind']) => catalog
    .filter((i) => i.kind === kind)
    .map((i) => ({ i, ...average(ratings, i.id) }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.avg - a.avg);
  const recent = [...ratings].filter((r) => r.comment).sort((a, b) => b.createdAt - a.createdAt).slice(0, 8);

  const Shelf = ({ title, kind }: { title: string; kind: MusicItem['kind'] }) => !ranked(kind).length ? null : (
    <View style={{ marginTop: 20 }}>
      <Text style={styles.h2}>{title}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }}>
        {ranked(kind).map(({ i, avg, count }, idx) => (
          <Pressable key={i.id} style={{ width: 120 }} onPress={() => openItem(i.id)}>
            <View>
              <Cover item={i} size={120} />
              <Text style={styles.rank}>{idx + 1}</Text>
            </View>
            <Text style={styles.title} numberOfLines={1}>{i.title}</Text>
            <Text style={styles.sub} numberOfLines={1}>{i.artist} · {i.year}</Text>
            <Text style={styles.avg}>{count ? `평균 ★ ${avg.toFixed(1)}` : '평가 없음'}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 24 }}>
      <ChartSection openItem={openItem} />
      <Shelf title="뮤직피디아 별점 높은 앨범" kind="album" />
      <Shelf title="뮤직피디아 별점 높은 곡" kind="track" />
      <View style={{ paddingHorizontal: 16, marginTop: 24 }}>
        <Text style={[styles.h2, { paddingHorizontal: 0 }]}>지금 올라온 한줄평</Text>
        {recent.length === 0 && <Text style={{ color: C.sub }}>아직 한줄평이 없어요. 검색에서 첫 평가를 남겨보세요!</Text>}
        {recent.map((r) => <RatingRow key={r.id} rating={r} onItem={openItem} onUser={openUser} />)}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  h2: { fontSize: 19, fontWeight: '800', color: C.text, marginBottom: 10, paddingHorizontal: 16 },
  title: { fontWeight: '700', fontSize: 14, marginTop: 6, color: C.text },
  sub: { color: C.sub, fontSize: 12 },
  avg: { color: C.star, fontSize: 12, fontWeight: '700', marginTop: 2 },
  rank: { position: 'absolute', left: 8, top: 2, color: '#fff', fontSize: 30, fontWeight: '900', textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 4 },
});
