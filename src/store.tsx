import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { backend, Snapshot } from './backend';
import { MusicItem, Rating } from './types';

interface Store extends Snapshot {
  catalog: MusicItem[];
  ready: boolean;
  mode: 'supabase' | 'local';
  error: string | null;
  signUp: (handle: string, pw: string) => Promise<void>;
  signIn: (handle: string, pw: string) => Promise<void>;
  logout: () => Promise<void>;
  remember: (items: MusicItem[]) => void; // 검색 결과를 화면 이동용으로 기억
  rate: (itemId: string, score: number, comment: string) => Promise<void>;
  removeRating: (itemId: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const Ctx = createContext<Store | null>(null);
const empty: Snapshot = { me: null, users: [], ratings: [], items: [] };

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [snap, setSnap] = useState<Snapshot>(empty);
  const [seen, setSeen] = useState<MusicItem[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try { setSnap(await backend.load()); setError(null); }
    catch (e: any) { setError(e?.message ?? '불러오기 실패'); }
  }, []);
  useEffect(() => { refresh().finally(() => setReady(true)); }, [refresh]);

  const catalog = useMemo(() => {
    const m = new Map<string, MusicItem>();
    for (const i of [...seen, ...snap.items]) if (!m.has(i.id)) m.set(i.id, i);
    return [...m.values()];
  }, [seen, snap.items]);

  const value: Store = {
    ...snap, catalog, ready, error, mode: backend.mode, refresh,
    signUp: async (h, p) => { await backend.signUp(h, p); await refresh(); },
    signIn: async (h, p) => { await backend.signIn(h, p); await refresh(); },
    logout: async () => { await backend.signOut(); await refresh(); },
    remember: (items) => setSeen((prev) => [...items, ...prev.filter((p) => !items.some((i) => i.id === p.id))].slice(0, 300)),
    rate: async (itemId, score, comment) => {
      const item = catalog.find((i) => i.id === itemId);
      if (!snap.me || !item) return;
      const r = await backend.saveRating(snap.me, item, score, comment);
      setSnap((s) => ({ ...s, ratings: [r, ...s.ratings.filter((x) => !(x.userId === r.userId && x.itemId === r.itemId))],
        items: s.items.some((i) => i.id === item.id) ? s.items : [item, ...s.items] }));
    },
    removeRating: async (itemId) => {
      if (!snap.me) return;
      await backend.deleteRating(snap.me, itemId);
      setSnap((s) => ({ ...s, ratings: s.ratings.filter((x) => !(x.userId === snap.me!.id && x.itemId === itemId)) }));
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider missing');
  return s;
}

export function average(ratings: Rating[], itemId: string) {
  const list = ratings.filter((r) => r.itemId === itemId);
  if (!list.length) return { avg: 0, count: 0 };
  return { avg: list.reduce((a, r) => a + r.score, 0) / list.length, count: list.length };
}
