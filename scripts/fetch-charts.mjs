// Apple Music 공개 차트(RSS)를 받아 앱이 읽을 charts.json 을 만듭니다.
// Apple 차트 서버는 브라우저 직접 호출(CORS)을 막아서, 배포할 때 이 스크립트로 미리 받아 같이 올립니다.
// 사용: node scripts/fetch-charts.mjs dist/charts.json
import { writeFile } from 'node:fs/promises';

const out = process.argv[2] ?? 'charts.json';
const COUNTRIES = { kr: '한국', us: '미국' };
const NEW_DAYS = 45; // 이 기간 안에 나온 곡/앨범을 "최근 신곡·신보"로

const PALETTES = [['#ff7a59', '#7b2ff7'], ['#0f2027', '#2c5364'], ['#f7971e', '#ffd200'], ['#2193b0', '#6dd5ed'],
  ['#c33764', '#1d2671'], ['#434343', '#000000'], ['#1a2a6c', '#b21f1f'], ['#56ab2f', '#a8e063']];
const palette = (s) => PALETTES[[...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % PALETTES.length];

async function feed(country, kind) {
  const url = `https://rss.marketingtools.apple.com/api/v2/${country}/music/most-played/100/${kind}.json`;
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return (await res.json()).feed.results ?? [];
    } catch {}
    await new Promise((r) => setTimeout(r, 1500));
  }
  console.warn('failed', url);
  return [];
}

const toItem = (r, kind) => ({
  id: `${kind === 'albums' ? 'it-al' : 'it-tr'}-${r.id}`,
  kind: kind === 'albums' ? 'album' : 'track',
  title: r.name,
  artist: r.artistName,
  year: Number((r.releaseDate ?? '').slice(0, 4)) || 0,
  releaseDate: r.releaseDate ?? null,
  genre: (r.genres ?? []).map((g) => g.name).find((n) => n !== '음악' && n !== 'Music') ?? '',
  coverUrl: r.artworkUrl100?.replace('100x100bb', '600x600bb'),
  palette: palette(String(r.id)),
});

const charts = {};
const pool = new Map();
for (const c of Object.keys(COUNTRIES)) {
  charts[c] = { label: COUNTRIES[c] };
  for (const kind of ['songs', 'albums']) {
    const items = (await feed(c, kind)).map((r) => toItem(r, kind));
    charts[c][kind] = items.slice(0, 50);
    items.forEach((it, rank) => {
      const prev = pool.get(it.id);
      const score = 100 - rank;
      pool.set(it.id, { ...it, score: (prev?.score ?? 0) + score });
    });
  }
}

const cutoff = Date.now() - NEW_DAYS * 86400000;
const fresh = [...pool.values()].filter((i) => i.releaseDate && Date.parse(i.releaseDate) >= cutoff)
  .sort((a, b) => b.releaseDate.localeCompare(a.releaseDate) || b.score - a.score);
const strip = ({ score, ...i }) => i;

const data = {
  updated: new Date().toISOString(),
  source: 'Apple Music 인기 차트',
  charts,
  newReleases: {
    albums: fresh.filter((i) => i.kind === 'album').slice(0, 30).map(strip),
    songs: fresh.filter((i) => i.kind === 'track').slice(0, 30).map(strip),
  },
};
await writeFile(out, JSON.stringify(data));
console.log(`wrote ${out}: kr ${charts.kr.songs.length}/${charts.kr.albums.length}, us ${charts.us.songs.length}/${charts.us.albums.length}, new ${data.newReleases.albums.length}/${data.newReleases.songs.length}`);
