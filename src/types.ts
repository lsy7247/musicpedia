export type ItemKind = 'album' | 'track';

export interface MusicItem {
  id: string;
  kind: ItemKind;
  title: string;
  artist: string;
  year: number;
  releaseDate?: string; // YYYY-MM-DD (차트/신보용)
  album?: string; // 곡일 때 수록 앨범
  albumId?: string; // 곡일 때 수록 앨범의 id
  trackNo?: number;
  disc?: number;
  durationMs?: number;
  genre: string;
  // 클래식 음반용 (MusicBrainz는 작곡가·지휘자·오케스트라를 따로 기록)
  classical?: { composer: string; work: string; conductor?: string; orchestra?: string; label?: string };
  mbid?: string; // MusicBrainz ID
  coverUrl?: string; // 실제 서비스에서는 Spotify/MusicBrainz 커버 URL
  palette: [string, string];
}

export interface User {
  id: string;
  name: string;
  handle: string;
  provider: 'local' | 'google' | 'naver';
  bio?: string;
}

export interface Rating {
  id: string;
  userId: string;
  itemId: string;
  score: number; // 0.5 ~ 5.0, 0.5 단위
  comment: string; // 한줄평 (최대 100자)
  createdAt: number;
}

export const COMMENT_MAX = 100;
