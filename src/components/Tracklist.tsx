import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { fetchTracklist } from '../catalog';
import { average, useStore } from '../store';
import { C } from '../theme';
import { MusicItem } from '../types';
import { StarInput } from './Stars';

const mmss = (ms?: number) => (ms ? `${Math.floor(ms / 60000)}:${String(Math.round((ms % 60000) / 1000)).padStart(2, '0')}` : '');

/** 앨범 화면 안의 수록곡: 곡마다 평균 별점 막대 + 내 별점 바로 입력 */
export function Tracklist({ album, openItem }: { album: MusicItem; openItem: (id: string) => void }) {
  const { catalog, ratings, me, rate, removeRating, remember } = useStore();
  const [remote, setRemote] = useState<MusicItem[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const isRemote = album.id.startsWith('it-') || album.id.startsWith('mb-') || !!album.mbid;
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!isRemote) return;
    let alive = true;
    setLoading(true);
    setFailed(false);
    fetchTracklist(album)
      .then((t) => { if (alive) { remember(t); setRemote(t); } })
      .catch(() => alive && setFailed(true))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [album.id, attempt]);

  // 서버에서 받은 목록이 없으면, 이미 평가된 곡 중 이 앨범 곡으로 채움
  const tracks = useMemo(() => {
    const saved = catalog.filter((i) => i.kind === 'track' && i.albumId === album.id);
    const list = remote?.length ? remote : saved;
    return [...list].sort((a, b) => (a.disc ?? 1) - (b.disc ?? 1) || (a.trackNo ?? 999) - (b.trackNo ?? 999));
  }, [remote, catalog, album.id]);

  const stats = tracks.map((t) => ({ t, ...average(ratings, t.id), mine: ratings.find((r) => r.itemId === t.id && r.userId === me?.id) }));
  const rated = stats.filter((s) => s.count > 0);
  const albumAvg = rated.length ? rated.reduce((a, s) => a + s.avg, 0) / rated.length : 0;
  const best = rated.length ? rated.reduce((a, b) => (b.avg > a.avg ? b : a)) : null;
  const myRated = stats.filter((s) => s.mine);
  const multiDisc = new Set(tracks.map((t) => t.disc ?? 1)).size > 1;

  if (!tracks.length) {
    return (
      <View style={{ marginTop: 24 }}>
        <Text style={styles.h3}>수록곡</Text>
        {loading ? <ActivityIndicator style={{ marginTop: 12 }} /> :
          <Pressable onPress={() => setAttempt((a) => a + 1)}>
            <Text style={styles.sub}>{failed ? '음반 서버가 바빠서 수록곡을 못 불러왔어요. ' : '수록곡 정보가 없어요. '}
              <Text style={{ color: C.accent, fontWeight: '700' }}>다시 시도</Text></Text>
          </Pressable>}
      </View>
    );
  }

  return (
    <View style={{ marginTop: 24 }}>
      <Text style={styles.h3}>수록곡 {tracks.length}</Text>
      <View style={styles.summary}>
        <Summary k="수록곡 평균" v={rated.length ? `★ ${albumAvg.toFixed(1)}` : '-'} sub={`${rated.length}곡 평가됨`} />
        <Summary k="최고 평점 곡" v={best ? best.t.title : '-'} sub={best ? `★ ${best.avg.toFixed(1)}` : ''} />
        <Summary k="내가 평가한 곡" v={`${myRated.length} / ${tracks.length}`} sub={myRated.length ? `내 평균 ${(myRated.reduce((a, s) => a + s.mine!.score, 0) / myRated.length).toFixed(1)}` : '별을 눌러 평가'} />
      </View>

      {stats.map(({ t, avg, count, mine }, idx) => {
        const top = best?.t.id === t.id;
        const newDisc = multiDisc && (idx === 0 || (stats[idx - 1].t.disc ?? 1) !== (t.disc ?? 1));
        return (
          <View key={t.id}>
            {newDisc && <Text style={styles.disc}>Disc {t.disc ?? 1}</Text>}
            <View style={styles.row}>
              <Text style={[styles.no, top && { color: C.accent }]}>{t.trackNo ?? idx + 1}</Text>
              <View style={{ flex: 1, gap: 6 }}>
                <Pressable onPress={() => openItem(t.id)} style={styles.titleLine}>
                  <Text style={[styles.title, top && { color: C.accent }]} numberOfLines={2}>{t.title}</Text>
                  <Text style={styles.dur}>{mmss(t.durationMs)}</Text>
                </Pressable>
                <View style={styles.barLine}>
                  <View style={styles.track}><View style={[styles.bar, { width: `${(avg / 5) * 100}%` }, top && { backgroundColor: C.accent }]} /></View>
                  <Text style={styles.avg}>{count ? `${avg.toFixed(1)} (${count})` : '평가 없음'}</Text>
                </View>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <StarInput size={22} value={mine?.score ?? 0}
                  onChange={(v) => { (v ? rate(t.id, v, mine?.comment ?? '') : removeRating(t.id)).catch(() => {}); }} />
                <Text style={styles.mine}>{mine ? `내 별점 ${mine.score.toFixed(1)}` : ' '}</Text>
              </View>
            </View>
          </View>
        );
      })}
      {loading && <ActivityIndicator style={{ marginTop: 8 }} />}
    </View>
  );
}

function Summary({ k, v, sub }: { k: string; v: string; sub: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.sk}>{k}</Text>
      <Text style={styles.sv} numberOfLines={1}>{v}</Text>
      <Text style={styles.ss} numberOfLines={1}>{sub}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  h3: { fontSize: 17, fontWeight: '800', color: C.text },
  sub: { color: C.sub, fontSize: 12, marginTop: 6 },
  summary: { flexDirection: 'row', gap: 10, marginTop: 10, marginBottom: 4, padding: 12, borderRadius: 12, backgroundColor: C.soft },
  sk: { fontSize: 11, color: C.sub },
  sv: { fontSize: 15, fontWeight: '800', color: C.text, marginTop: 2 },
  ss: { fontSize: 11, color: C.sub, marginTop: 1 },
  disc: { marginTop: 12, fontSize: 12, fontWeight: '700', color: C.sub },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderColor: C.line },
  no: { width: 20, textAlign: 'center', color: C.sub, fontWeight: '700' },
  titleLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { flexShrink: 1, fontSize: 14, fontWeight: '700', color: C.text },
  dur: { fontSize: 11, color: C.sub },
  barLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  track: { flex: 1, height: 6, borderRadius: 3, backgroundColor: '#eee', maxWidth: 110 },
  bar: { height: 6, borderRadius: 3, backgroundColor: C.star },
  avg: { fontSize: 11, color: C.sub, fontWeight: '600' },
  mine: { fontSize: 10, color: C.accent, marginTop: 2 },
});
