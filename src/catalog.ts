import { Platform } from 'react-native';
import { MusicItem } from './types';

// 실제 음반 검색: MusicBrainz(깊이, 클래식/명반) + iTunes 검색 API(최신 발매, 고화질 표지)
// 둘 다 무료이고 키가 필요 없습니다. 재생 기능은 쓰지 않고 카탈로그와 표지만 가져옵니다.

const MB = 'https://musicbrainz.org/ws/2';
const ITUNES = 'https://itunes.apple.com/search';
// MusicBrainz는 앱 이름이 담긴 User-Agent를 요구합니다 (브라우저는 직접 못 바꿔서 웹에선 생략)
const MB_HEADERS: Record<string, string> = Platform.OS === 'web' ? {} : { 'User-Agent': 'Musicpedia/0.1 (prototype)' };

const PALETTES: [string, string][] = [
  ['#ff7a59', '#7b2ff7'], ['#0f2027', '#2c5364'], ['#f7971e', '#ffd200'], ['#2193b0', '#6dd5ed'],
  ['#c33764', '#1d2671'], ['#434343', '#000000'], ['#1a2a6c', '#b21f1f'], ['#56ab2f', '#a8e063'],
];
const paletteFor = (s: string) => PALETTES[[...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % PALETTES.length];
const year = (d?: string) => (d ? Number(d.slice(0, 4)) || 0 : 0);
const norm = (s: string) => s.toLowerCase().replace(/\(.*?\)|\[.*?\]/g, '').replace(/[^\p{L}\p{N}]/gu, '');
const credit = (ac?: { name: string; joinphrase?: string }[]) => (ac ?? []).map((a) => a.name + (a.joinphrase ?? '')).join('') || '알 수 없음';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function getJSON(url: string, headers: Record<string, string> = {}) {
  const res = await fetch(url, { headers: { Accept: 'application/json', ...headers } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

// MusicBrainz는 초당 1회 제한이 있고, 바쁠 때 503(busy)을 자주 돌려줍니다.
// 요청을 한 줄로 세워 1.1초 간격을 두고, 503이면 Retry-After만큼 기다렸다 최대 4번 시도합니다.
let mbQueue: Promise<unknown> = Promise.resolve();
let mbLast = 0;
function mbGet(path: string): Promise<any> {
  const run = async () => {
    for (let attempt = 0; attempt < 4; attempt++) {
      const wait = mbLast + 1100 - Date.now();
      if (wait > 0) await sleep(wait);
      mbLast = Date.now();
      const res = await fetch(`${MB}${path}`, { headers: { Accept: 'application/json', ...MB_HEADERS } });
      if (res.ok) return res.json();
      if (res.status !== 503 && res.status !== 429) throw new Error(`MusicBrainz ${res.status}`);
      await sleep((Number(res.headers.get('retry-after')) || 1) * 1000 + attempt * 700);
    }
    throw new Error('MusicBrainz busy');
  };
  const p = mbQueue.then(run, run);
  mbQueue = p.catch(() => {});
  return p;
}

async function searchMusicBrainz(q: string, kind: 'album' | 'track'): Promise<MusicItem[]> {
  const query = encodeURIComponent(q);
  if (kind === 'album') {
    const data = await mbGet(`/release-group?query=${query}&fmt=json&limit=15`);
    return (data['release-groups'] ?? []).map((g: any): MusicItem => ({
      id: `mb-rg-${g.id}`, kind: 'album', mbid: g.id, title: g.title, artist: credit(g['artist-credit']),
      year: year(g['first-release-date']), genre: g['primary-type'] ?? 'Album',
      coverUrl: `https://coverartarchive.org/release-group/${g.id}/front-250`, palette: paletteFor(g.id),
    }));
  }
  const data = await mbGet(`/recording?query=${query}&fmt=json&limit=15`);
  return (data.recordings ?? []).map((r: any): MusicItem => {
    const rel = r.releases?.[0];
    const rg = rel?.['release-group']?.id;
    return {
      id: `mb-rec-${r.id}`, kind: 'track', mbid: r.id, title: r.title, artist: credit(r['artist-credit']),
      album: rel?.title, year: year(r['first-release-date']), genre: 'Track',
      coverUrl: rg ? `https://coverartarchive.org/release-group/${rg}/front-250` : undefined, palette: paletteFor(r.id),
    };
  });
}

async function searchITunes(q: string, kind: 'album' | 'track'): Promise<MusicItem[]> {
  const entity = kind === 'album' ? 'album' : 'song';
  const data = await getJSON(`${ITUNES}?term=${encodeURIComponent(q)}&media=music&entity=${entity}&limit=15`);
  return (data.results ?? []).map((r: any): MusicItem => {
    const art = (r.artworkUrl100 as string | undefined)?.replace('100x100bb', '600x600bb');
    return kind === 'album'
      ? { id: `it-al-${r.collectionId}`, kind: 'album', title: r.collectionName, artist: r.artistName, year: year(r.releaseDate),
          genre: r.primaryGenreName ?? 'Album', coverUrl: art, palette: paletteFor(String(r.collectionId)) }
      : { id: `it-tr-${r.trackId}`, kind: 'track', title: r.trackName, artist: r.artistName, album: r.collectionName,
          year: year(r.releaseDate), genre: r.primaryGenreName ?? 'Track', coverUrl: art, palette: paletteFor(String(r.trackId)) };
  });
}

/** 두 곳을 동시에 검색하고 같은 음반은 하나로 합칩니다 (iTunes 표지 우선, MusicBrainz ID 유지) */
export async function searchCatalog(q: string, kind: 'album' | 'track'): Promise<{ items: MusicItem[]; failed: string[] }> {
  const [mb, it] = await Promise.allSettled([searchMusicBrainz(q, kind), searchITunes(q, kind)]);
  const failed = [mb.status === 'rejected' && 'MusicBrainz', it.status === 'rejected' && 'iTunes'].filter(Boolean) as string[];
  const mbItems = mb.status === 'fulfilled' ? mb.value : [];
  const itItems = it.status === 'fulfilled' ? it.value : [];
  const out: MusicItem[] = [];
  const seen = new Map<string, MusicItem>();
  for (const item of [...itItems, ...mbItems]) {
    const key = `${norm(item.title)}|${norm(item.artist)}`;
    const prev = seen.get(key);
    if (prev) {
      prev.mbid ??= item.mbid;
      prev.coverUrl ??= item.coverUrl;
      if (!prev.year || (item.year && item.year < prev.year)) prev.year = item.year;
      continue;
    }
    seen.set(key, item);
    out.push(item);
  }
  return { items: out, failed };
}

/**
 * 앨범의 수록곡 목록. iTunes 앨범이면 iTunes lookup, MusicBrainz ID가 있으면 대표 발매본의 트랙.
 * 반환하는 곡은 검색 결과와 같은 id 규칙(it-tr-…, mb-rec-…)을 써서 평가가 한곳에 모입니다.
 */
export async function fetchTracklist(album: MusicItem): Promise<MusicItem[]> {
  const base = { kind: 'track' as const, album: album.title, albumId: album.id, year: album.year, genre: album.genre, coverUrl: album.coverUrl, palette: album.palette };
  const fromITunes = async (collectionId: string) => {
    const data = await getJSON(`https://itunes.apple.com/lookup?id=${collectionId}&entity=song`);
    return (data.results ?? []).filter((r: any) => r.wrapperType === 'track').map((r: any): MusicItem => ({
      ...base, id: `it-tr-${r.trackId}`, title: r.trackName, artist: r.artistName ?? album.artist,
      trackNo: r.trackNumber, disc: r.discNumber, durationMs: r.trackTimeMillis,
    }));
  };
  const fromMusicBrainz = async (rgid: string) => {
    const data = await mbGet(`/release?release-group=${rgid}&inc=recordings+artist-credits&fmt=json&limit=50`);
    const releases: any[] = data.releases ?? [];
    // 대표 발매본 고르기: 공식 발매본에서 가장 흔한 곡 수(= 정규 구성)를 찾고, 그중 가장 이른 것
    const official = releases.filter((r) => r.status === 'Official' || !r.status);
    const pool = official.length ? official : releases;
    const count = (r: any) => (r.media ?? []).reduce((a: number, m: any) => a + (m.tracks?.length ?? 0), 0);
    const freq = new Map<number, number>();
    for (const r of pool) if (count(r)) freq.set(count(r), (freq.get(count(r)) ?? 0) + 1);
    const typical = [...freq.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0];
    const pick = pool
      .filter((r) => count(r) === typical)
      .sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'))[0] ?? pool[0];
    if (!pick) return [];
    // LP/카세트는 면(A/B)이 media로 나뉘어 있어, 한 장으로 합쳐 번호를 이어 붙입니다
    const sides = (pick.media ?? []).every((m: any) => /Vinyl|Cassette|Reel/i.test(m.format ?? ''));
    let running = 0;
    return (pick.media ?? []).flatMap((m: any, di: number) => (m.tracks ?? []).map((t: any): MusicItem => ({
      ...base, id: `mb-rec-${t.recording?.id ?? t.id}`, mbid: t.recording?.id, title: t.title,
      artist: credit(t['artist-credit'] ?? t.recording?.['artist-credit']) === '알 수 없음' ? album.artist : credit(t['artist-credit'] ?? t.recording?.['artist-credit']),
      trackNo: sides ? ++running : Number(t.position) || undefined, disc: sides ? 1 : m.position ?? di + 1, durationMs: t.length ?? t.recording?.length,
    })));
  };

  const itId = album.id.startsWith('it-al-') ? album.id.slice(6) : null;
  const rgid = album.mbid ?? (album.id.startsWith('mb-rg-') ? album.id.slice(6) : null);
  if (itId) {
    try { const t = await fromITunes(itId); if (t.length) return t; } catch {}
  }
  if (rgid) return fromMusicBrainz(rgid);
  // 차트에서 온 앨범처럼 MusicBrainz ID가 없으면 제목+아티스트로 찾아서 시도
  const esc = (v: string) => v.replace(/["\\]/g, ' ');
  const found = await mbGet(`/release-group?query=${encodeURIComponent(`releasegroup:"${esc(album.title)}" AND artist:"${esc(album.artist)}"`)}&fmt=json&limit=1`);
  const g = found['release-groups']?.[0];
  return g && (g.score ?? 0) >= 85 ? fromMusicBrainz(g.id) : [];
}
