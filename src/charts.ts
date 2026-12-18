import { Platform } from 'react-native';
import { MusicItem } from './types';

// 배포 때 scripts/fetch-charts.mjs 가 만든 charts.json (Apple Music 인기 차트, 6시간마다 갱신)
const SITE = 'https://lsy7247.github.io/musicpedia/charts.json';

export interface ChartData {
  updated: string;
  source: string;
  charts: Record<string, { label: string; songs: MusicItem[]; albums: MusicItem[] }>;
  newReleases: { albums: MusicItem[]; songs: MusicItem[] };
}

export async function fetchCharts(): Promise<ChartData | null> {
  // 웹은 같은 사이트의 파일을, 휴대폰 앱은 배포된 사이트의 파일을 읽습니다
  const urls = Platform.OS === 'web' ? ['./charts.json', SITE] : [SITE];
  for (const url of urls) {
    try {
      const res = await fetch(url, { cache: 'no-cache' } as RequestInit);
      if (res.ok) return await res.json();
    } catch {}
  }
  return null;
}
