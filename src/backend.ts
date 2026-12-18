import AsyncStorage from '@react-native-async-storage/async-storage';
import 'react-native-url-polyfill/auto';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { CATALOG, SEED_RATINGS, USERS } from './data';
import { MusicItem, Rating, User } from './types';

/**
 * 데이터 저장소. 두 가지 모드:
 * - Supabase 모드: EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY 가 있으면 사용 (여러 사람이 공유)
 * - 체험 모드: 없으면 기기 안에만 저장 + 샘플 사용자/평가
 */
export interface Snapshot { me: User | null; users: User[]; ratings: Rating[]; items: MusicItem[] }

export interface Backend {
  mode: 'supabase' | 'local';
  load(): Promise<Snapshot>;
  signUp(handle: string, password: string): Promise<User>;
  signIn(handle: string, password: string): Promise<User>;
  signOut(): Promise<void>;
  saveRating(me: User, item: MusicItem, score: number, comment: string): Promise<Rating>;
  deleteRating(me: User, itemId: string): Promise<void>;
}

export const HANDLE_RE = /^[a-z0-9_]{3,20}$/;
// Supabase는 이메일 기반이라, 아이디를 내부용 가짜 이메일로 바꿔 씁니다 (대시보드에서 이메일 확인 끄기 필요)
const toEmail = (handle: string) => `${handle}@users.musicpedia.app`;

// ---------- Supabase ----------
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

function itemToRow(i: MusicItem) {
  return {
    id: i.id, kind: i.kind, mbid: i.mbid ?? null, title: i.title, artist: i.artist, year: i.year || null,
    album: i.album ?? null, album_id: i.albumId ?? null, track_no: i.trackNo ?? null, disc: i.disc ?? null, duration_ms: i.durationMs ?? null,
    genre: i.genre, cover_url: i.coverUrl ?? null, palette: i.palette,
    composer: i.classical?.composer ?? null, work: i.classical?.work ?? null,
    conductor: i.classical?.conductor ?? null, orchestra: i.classical?.orchestra ?? null, label: i.classical?.label ?? null,
  };
}
function rowToItem(r: any): MusicItem {
  return {
    id: r.id, kind: r.kind, mbid: r.mbid ?? undefined, title: r.title, artist: r.artist, year: r.year ?? 0,
    album: r.album ?? undefined, albumId: r.album_id ?? undefined, trackNo: r.track_no ?? undefined, disc: r.disc ?? undefined, durationMs: r.duration_ms ?? undefined,
    genre: r.genre ?? '', coverUrl: r.cover_url ?? undefined,
    palette: (r.palette as [string, string]) ?? ['#434343', '#000000'],
    classical: r.composer ? { composer: r.composer, work: r.work ?? '', conductor: r.conductor ?? undefined, orchestra: r.orchestra ?? undefined, label: r.label ?? undefined } : undefined,
  };
}
const rowToUser = (p: any): User => ({ id: p.id, name: p.name, handle: p.handle, provider: 'local', bio: p.bio ?? undefined });
const rowToRating = (r: any): Rating => ({
  id: r.id, userId: r.user_id, itemId: r.item_id, score: Number(r.score), comment: r.comment ?? '', createdAt: Date.parse(r.created_at),
});

function supabaseBackend(sb: SupabaseClient): Backend {
  const profile = async (id: string) => {
    const { data, error } = await sb.from('profiles').select('*').eq('id', id).single();
    if (error) throw error;
    return rowToUser(data);
  };
  return {
    mode: 'supabase',
    async load() {
      const [{ data: s }, users, ratings] = await Promise.all([
        sb.auth.getSession(),
        sb.from('profiles').select('*'),
        sb.from('ratings').select('*, music_items(*)').order('created_at', { ascending: false }).limit(1000),
      ]);
      if (users.error) throw users.error;
      if (ratings.error) throw ratings.error;
      const items = new Map<string, MusicItem>();
      for (const r of ratings.data ?? []) if (r.music_items) items.set(r.item_id, rowToItem(r.music_items));
      const allUsers = (users.data ?? []).map(rowToUser);
      return {
        me: s.session ? allUsers.find((u) => u.id === s.session!.user.id) ?? null : null,
        users: allUsers,
        ratings: (ratings.data ?? []).map(rowToRating),
        items: [...items.values()],
      };
    },
    async signUp(handle, password) {
      const { data, error } = await sb.auth.signUp({ email: toEmail(handle), password, options: { data: { handle, name: handle } } });
      if (error) throw new Error(error.message.includes('registered') ? '이미 있는 아이디예요' : error.message);
      if (!data.session) throw new Error('Supabase에서 이메일 확인(Confirm email)을 꺼주세요');
      return profile(data.user!.id);
    },
    async signIn(handle, password) {
      const { data, error } = await sb.auth.signInWithPassword({ email: toEmail(handle), password });
      if (error) throw new Error('아이디 또는 비밀번호가 맞지 않아요');
      return profile(data.user.id);
    },
    async signOut() { await sb.auth.signOut(); },
    async saveRating(me, item, score, comment) {
      const up = await sb.from('music_items').upsert(itemToRow(item));
      if (up.error) throw up.error;
      const { data, error } = await sb.from('ratings')
        .upsert({ user_id: me.id, item_id: item.id, score, comment: comment.trim() || null, created_at: new Date().toISOString() }, { onConflict: 'user_id,item_id' })
        .select().single();
      if (error) throw error;
      return rowToRating(data);
    },
    async deleteRating(me, itemId) {
      const { error } = await sb.from('ratings').delete().eq('user_id', me.id).eq('item_id', itemId);
      if (error) throw error;
    },
  };
}

// ---------- 체험 모드 (기기 저장) ----------
const KEY = 'musicpedia:v2';
interface LocalState { accounts: { user: User; pw: string }[]; meId: string | null; ratings: Rating[]; items: MusicItem[] }

// 체험 모드 전용의 간단한 해시. 실제 비밀번호 보안은 Supabase 모드에서 서버가 처리합니다.
const weakHash = (s: string) => [...s].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) | 0, 17).toString(36);

function localBackend(): Backend {
  const read = async (): Promise<LocalState> => {
    try {
      const raw = await AsyncStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    return { accounts: [], meId: null, ratings: [], items: [] };
  };
  const write = async (s: LocalState) => { try { await AsyncStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
  return {
    mode: 'local',
    async load() {
      const s = await read();
      const accounts = s.accounts.map((a) => a.user);
      const me = accounts.find((u) => u.id === s.meId) ?? null;
      const mine = s.ratings.filter((r) => r.userId === me?.id);
      return { me, users: [...(me ? [me] : []), ...USERS], ratings: [...mine, ...SEED_RATINGS], items: [...s.items, ...CATALOG] };
    },
    async signUp(handle, password) {
      const s = await read();
      if (s.accounts.some((a) => a.user.handle === handle)) throw new Error('이미 있는 아이디예요');
      const user: User = { id: `local-${handle}`, name: handle, handle, provider: 'local' };
      s.accounts.push({ user, pw: weakHash(password) });
      s.meId = user.id;
      await write(s);
      return user;
    },
    async signIn(handle, password) {
      const s = await read();
      const acc = s.accounts.find((a) => a.user.handle === handle && a.pw === weakHash(password));
      if (!acc) throw new Error('아이디 또는 비밀번호가 맞지 않아요');
      s.meId = acc.user.id;
      await write(s);
      return acc.user;
    },
    async signOut() { const s = await read(); s.meId = null; await write(s); },
    async saveRating(me, item, score, comment) {
      const s = await read();
      const rating: Rating = { id: `${me.id}-${item.id}`, userId: me.id, itemId: item.id, score, comment: comment.trim(), createdAt: Date.now() };
      s.ratings = [rating, ...s.ratings.filter((r) => !(r.userId === me.id && r.itemId === item.id))];
      if (!CATALOG.some((c) => c.id === item.id)) s.items = [item, ...s.items.filter((i) => i.id !== item.id)];
      await write(s);
      return rating;
    },
    async deleteRating(me, itemId) {
      const s = await read();
      s.ratings = s.ratings.filter((r) => !(r.userId === me.id && r.itemId === itemId));
      await write(s);
    },
  };
}

export const backend: Backend = url && key
  ? supabaseBackend(createClient(url, key, { auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } }))
  : localBackend();
