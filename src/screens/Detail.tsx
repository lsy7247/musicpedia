import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Cover } from '../components/Cover';
import { RatingRow } from '../components/RatingRow';
import { StarInput, Stars } from '../components/Stars';
import { Tracklist } from '../components/Tracklist';
import { average, useStore } from '../store';
import { C } from '../theme';
import { COMMENT_MAX } from '../types';

const LABELS: Record<number, string> = {
  0.5: '최악이에요', 1: '싫어요', 1.5: '재미없어요', 2: '별로예요', 2.5: '부족해요',
  3: '보통이에요', 3.5: '볼만해요', 4: '좋아요', 4.5: '훌륭해요', 5: '최고예요!',
};

export function Detail({ itemId, openItem, openUser }: { itemId: string; openItem: (id: string) => void; openUser: (id: string) => void }) {
  const { catalog, ratings, me, rate, removeRating } = useStore();
  const item = catalog.find((i) => i.id === itemId);
  const mine = ratings.find((r) => r.itemId === itemId && r.userId === me?.id);
  const [score, setScore] = useState(mine?.score ?? 0);
  const [comment, setComment] = useState(mine?.comment ?? '');
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => { setScore(mine?.score ?? 0); setComment(mine?.comment ?? ''); }, [itemId]);
  if (!item) return <Text style={{ padding: 24, color: C.sub }}>음반 정보를 찾을 수 없어요</Text>;

  const { avg, count } = average(ratings, itemId);
  const others = ratings.filter((r) => r.itemId === itemId && r.userId !== me?.id);
  const dist = [5, 4, 3, 2, 1].map((s) => others.filter((r) => Math.ceil(r.score) === s).length + (mine && Math.ceil(mine.score) === s ? 1 : 0));
  const maxDist = Math.max(1, ...dist);
  const albumItem = item.albumId ? catalog.find((i) => i.id === item.albumId) : undefined;
  const sameArtist = catalog.filter((i) => i.id !== itemId && i.kind === 'album' && i.artist === item.artist).slice(0, 12);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={[styles.hero, { backgroundColor: item.palette[0] }]}>
        <Cover item={item} size={180} />
      </View>
      <View style={{ padding: 16 }}>
        <Text style={styles.kind}>{item.kind === 'track' ? '곡' : '앨범'} · {item.genre} · {item.year}</Text>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.artist}>{item.artist}</Text>
        {item.album && (
          <Pressable disabled={!albumItem} onPress={() => albumItem && openItem(albumItem.id)}>
            <Text style={[styles.sub, albumItem && { color: C.accent, fontWeight: '700' }]}>
              {item.trackNo ? `${item.trackNo}번 트랙 · ` : ''}{item.album} 수록{albumItem ? '  ›' : ''}
            </Text>
          </Pressable>
        )}

        {item.classical && (
          <View style={styles.classical}>
            <Info k="작곡가" v={item.classical.composer} />
            <Info k="작품" v={item.classical.work} />
            {item.classical.conductor && <Info k="지휘" v={item.classical.conductor} />}
            {item.classical.orchestra && <Info k="연주" v={item.classical.orchestra} />}
            {item.classical.label && <Info k="레이블" v={item.classical.label} />}
          </View>
        )}

        <View style={styles.avgBox}>
          <Text style={styles.avgNum}>{count ? avg.toFixed(1) : '-'}</Text>
          <View>
            <Stars value={Math.round(avg * 2) / 2} size={16} />
            <Text style={styles.sub}>평균 별점 ({count}명)</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 16 }}>
            {dist.map((n, idx) => (
              <View key={idx} style={styles.distRow}>
                <Text style={styles.distLabel}>{5 - idx}</Text>
                <View style={styles.distTrack}><View style={[styles.distBar, { width: `${(n / maxDist) * 100}%` }]} /></View>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.rateBox}>
          <Text style={styles.h3}>{mine ? '내 평가' : '평가하기'}</Text>
          <Text style={styles.label}>{score ? `${score.toFixed(1)}  ${LABELS[score]}` : '별을 눌러 평가해 주세요 (왼쪽 절반 = 0.5점)'}</Text>
          <StarInput value={score} onChange={(v) => { setScore(v); setSaved(false); }} />
          <TextInput value={comment} onChangeText={(t) => { setComment(t.slice(0, COMMENT_MAX)); setSaved(false); }}
            placeholder="한줄평을 남겨보세요 (선택)" placeholderTextColor="#999" style={styles.input} maxLength={COMMENT_MAX} />
          <Text style={styles.counter}>{comment.length}/{COMMENT_MAX}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable disabled={!score} style={[styles.save, !score && { opacity: 0.35 }]}
              onPress={async () => { try { await rate(itemId, score, comment); setSaved(true); } catch (e: any) { setErr(e?.message ?? '저장 실패'); } }}>
              <Text style={styles.saveText}>{saved ? '저장됨 ✓' : mine ? '수정하기' : '저장하기'}</Text>
            </Pressable>
            {mine && (
              <Pressable style={styles.del} onPress={async () => { await removeRating(itemId).catch(() => {}); setScore(0); setComment(''); }}>
                <Text style={{ color: C.sub, fontWeight: '700' }}>삭제</Text>
              </Pressable>
            )}
          </View>
          {!!err && <Text style={{ color: C.accent, fontSize: 12 }}>{err}</Text>}
        </View>

        {item.kind === 'album' && <Tracklist album={item} openItem={openItem} />}

        <Text style={[styles.h3, { marginTop: 24 }]}>다른 사람들의 한줄평 {others.length}</Text>
        {others.length === 0 && <Text style={styles.sub}>아직 한줄평이 없어요. 첫 번째로 남겨보세요!</Text>}
        {others.map((r) => <RatingRow key={r.id} rating={r} onItem={openItem} onUser={openUser} />)}

        {sameArtist.length > 0 && (
          <>
            <Text style={[styles.h3, { marginTop: 24 }]}>{item.artist}의 다른 작품</Text>
            <ScrollView horizontal contentContainerStyle={{ gap: 12 }}>
              {sameArtist.map((i) => (
                <Pressable key={i.id} onPress={() => openItem(i.id)} style={{ width: 96 }}>
                  <Cover item={i} size={96} />
                  <Text numberOfLines={1} style={{ fontSize: 13, marginTop: 4, fontWeight: '600' }}>{i.title}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </>
        )}
      </View>
    </ScrollView>
  );
}

function Info({ k, v }: { k: string; v: string }) {
  return (
    <View style={{ flexDirection: 'row', paddingVertical: 3 }}>
      <Text style={{ width: 56, color: C.sub, fontSize: 13 }}>{k}</Text>
      <Text style={{ flex: 1, fontSize: 13, color: C.text }}>{v}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', paddingVertical: 28 },
  kind: { color: C.sub, fontSize: 12 },
  title: { fontSize: 24, fontWeight: '900', color: C.text, marginTop: 4 },
  artist: { fontSize: 15, color: '#444', marginTop: 4 },
  classical: { marginTop: 12, padding: 12, backgroundColor: C.soft, borderRadius: 10 },
  avgBox: { flexDirection: 'row', alignItems: 'center', marginTop: 16, gap: 10, paddingVertical: 14, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line },
  avgNum: { fontSize: 36, fontWeight: '900', color: C.text },
  sub: { color: C.sub, fontSize: 12, marginTop: 4 },
  distRow: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 12 },
  distLabel: { fontSize: 10, color: C.sub, width: 8 },
  distTrack: { flex: 1, height: 5, backgroundColor: C.soft, borderRadius: 3 },
  distBar: { height: 5, backgroundColor: C.star, borderRadius: 3 },
  rateBox: { alignItems: 'center', marginTop: 20, padding: 16, backgroundColor: '#fff7f9', borderRadius: 14, gap: 10 },
  h3: { fontSize: 17, fontWeight: '800', color: C.text, alignSelf: 'flex-start' },
  label: { color: C.accent, fontWeight: '700' },
  input: { alignSelf: 'stretch', backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 10, height: 44, paddingHorizontal: 12, fontSize: 14 },
  counter: { alignSelf: 'flex-end', color: C.sub, fontSize: 11, marginTop: -6 },
  save: { backgroundColor: C.accent, paddingHorizontal: 28, height: 42, borderRadius: 21, justifyContent: 'center' },
  saveText: { color: '#fff', fontWeight: '800' },
  del: { paddingHorizontal: 18, height: 42, borderRadius: 21, justifyContent: 'center', backgroundColor: C.soft },
});
