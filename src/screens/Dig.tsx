import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Cover } from '../components/Cover';
import { useStore } from '../store';
import { C } from '../theme';

/** 디깅: 다른 사람들의 아카이브 둘러보기 */
export function Dig({ openUser }: { openUser: (id: string) => void }) {
  const { users, ratings, catalog, me } = useStore();
  const others = users.filter((u) => u.id !== me?.id);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 16, gap: 14 }}>
      <Text style={styles.lead}>다른 사람들의 아카이브를 구경하고 취향을 디깅해 보세요</Text>
      {others.map((u) => {
        const theirs = ratings.filter((r) => r.userId === u.id).sort((a, b) => b.score - a.score);
        const common = theirs.filter((r) => ratings.some((m) => m.userId === me?.id && m.itemId === r.itemId));
        return (
          <Pressable key={u.id} style={styles.card} onPress={() => openUser(u.id)}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={styles.avatar}><Text style={{ color: '#fff', fontWeight: '800' }}>{u.name[0]}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{u.name}</Text>
                <Text style={styles.sub}>{u.bio ?? '음악 기록 중'} · 평가 {theirs.length}</Text>
              </View>
              {common.length > 0 && <Text style={styles.common}>같이 들은 {common.length}</Text>}
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              {theirs.slice(0, 4).map((r) => <Cover key={r.id} item={catalog.find((i) => i.id === r.itemId)!} size={70} />)}
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  lead: { color: C.sub, fontSize: 13 },
  card: { padding: 14, borderRadius: 14, backgroundColor: C.soft },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#333', alignItems: 'center', justifyContent: 'center' },
  name: { fontWeight: '800', fontSize: 15, color: C.text },
  sub: { color: C.sub, fontSize: 12, marginTop: 2 },
  common: { color: C.accent, fontSize: 12, fontWeight: '700' },
});
