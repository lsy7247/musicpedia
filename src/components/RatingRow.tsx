import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useStore } from '../store';
import { C } from '../theme';
import { Rating } from '../types';
import { Cover } from './Cover';
import { Stars } from './Stars';

export function ago(t: number) {
  const d = Math.floor((Date.now() - t) / 86400000);
  return d <= 0 ? '오늘' : `${d}일 전`;
}

/** 피드/아카이브에서 쓰는 한 줄: 커버 + 제목 + 별점 + 한줄평 */
export function RatingRow({ rating, showUser = true, onItem, onUser }: {
  rating: Rating; showUser?: boolean; onItem: (id: string) => void; onUser?: (id: string) => void;
}) {
  const { catalog, users } = useStore();
  const item = catalog.find((i) => i.id === rating.itemId)!;
  const user = users.find((u) => u.id === rating.userId);
  return (
    <View style={styles.row}>
      <Pressable onPress={() => onItem(item.id)}><Cover item={item} size={64} /></Pressable>
      <View style={styles.body}>
        {showUser && user && (
          <Pressable onPress={() => onUser?.(user.id)}>
            <Text style={styles.user}>{user.name} <Text style={styles.sub}>· {ago(rating.createdAt)}</Text></Text>
          </Pressable>
        )}
        <Pressable onPress={() => onItem(item.id)}>
          <Text style={styles.title} numberOfLines={1}>
            {item.title} <Text style={styles.sub}>{item.kind === 'track' ? '곡' : '앨범'} · {item.artist}</Text>
          </Text>
        </Pressable>
        <View style={styles.scoreLine}>
          <Stars value={rating.score} />
          <Text style={styles.score}>{rating.score.toFixed(1)}</Text>
        </View>
        {!!rating.comment && <Text style={styles.comment} numberOfLines={2}>“{rating.comment}”</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', paddingVertical: 12, borderBottomWidth: 1, borderColor: C.line, gap: 12 },
  body: { flex: 1, gap: 3 },
  user: { fontWeight: '700', fontSize: 13, color: C.text },
  title: { fontWeight: '700', fontSize: 15, color: C.text },
  sub: { color: C.sub, fontWeight: '400', fontSize: 12 },
  scoreLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  score: { fontSize: 12, color: C.star, fontWeight: '700' },
  comment: { color: '#333', fontSize: 13, lineHeight: 18 },
});
