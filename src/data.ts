import { MusicItem, Rating, User } from './types';

// 프로토타입용 샘플 카탈로그. 실제 앱에서는 Spotify / MusicBrainz 검색 결과로 대체됩니다.
export const CATALOG: MusicItem[] = [
  { id: 'a1', kind: 'album', title: 'The Dream', artist: 'Sample Artist A', year: 2024, genre: 'K-Indie', palette: ['#ff7a59', '#7b2ff7'] },
  { id: 'a2', kind: 'album', title: '밤의 도시', artist: '새벽서점', year: 2023, genre: 'K-Indie', palette: ['#0f2027', '#2c5364'] },
  { id: 'a3', kind: 'album', title: 'Neon Summer', artist: 'Lumen', year: 2025, genre: 'Pop', palette: ['#f7971e', '#ffd200'] },
  { id: 'a4', kind: 'album', title: 'Blue Hour', artist: 'Paper Moon', year: 2022, genre: 'R&B', palette: ['#2193b0', '#6dd5ed'] },
  { id: 'a5', kind: 'album', title: '사계', artist: '한여름밴드', year: 2021, genre: 'Rock', palette: ['#56ab2f', '#a8e063'] },
  { id: 'a6', kind: 'album', title: 'Velvet Static', artist: 'Noise Garden', year: 2024, genre: 'Shoegaze', palette: ['#c33764', '#1d2671'] },
  { id: 'a7', kind: 'album', title: 'Concrete Poems', artist: 'MC Ondo', year: 2025, genre: 'Hip-hop', palette: ['#434343', '#000000'] },
  { id: 'a8', kind: 'album', title: 'Glass Garden', artist: 'Orbit Girls', year: 2026, genre: 'K-Pop', palette: ['#ee9ca7', '#ffdde1'] },
  { id: 'c1', kind: 'album', title: 'Beethoven: Symphony No. 9', artist: '빈 필하모닉', year: 1979, genre: 'Classical', palette: ['#3a2a1a', '#c9a227'],
    classical: { composer: '베토벤 (Ludwig van Beethoven)', work: '교향곡 9번 d단조 Op.125 "합창"', conductor: '(샘플) 지휘자', orchestra: 'Wiener Philharmoniker', label: '(샘플) 레이블' } },
  { id: 'c2', kind: 'album', title: 'Bach: Goldberg Variations', artist: '(샘플) 피아니스트', year: 1981, genre: 'Classical', palette: ['#1e1e1e', '#8e8e8e'],
    classical: { composer: '바흐 (Johann Sebastian Bach)', work: '골드베르크 변주곡 BWV 988', label: '(샘플) 레이블' } },
  { id: 'j1', kind: 'album', title: 'Midnight Standards', artist: '(샘플) 재즈 퀸텟', year: 1959, genre: 'Jazz', palette: ['#1a2a6c', '#b21f1f'] },
  { id: 'j2', kind: 'album', title: 'Blue Room Sessions', artist: '(샘플) 트리오', year: 1964, genre: 'Jazz', palette: ['#000428', '#004e92'] },
  { id: 't1', kind: 'track', title: '첫차', artist: '새벽서점', album: '밤의 도시', albumId: 'a2', trackNo: 2, durationMs: 214000, year: 2023, genre: 'K-Indie', palette: ['#0f2027', '#2c5364'] },
  { id: 't2', kind: 'track', title: 'Afterglow', artist: 'Lumen', album: 'Neon Summer', albumId: 'a3', trackNo: 1, durationMs: 198000, year: 2025, genre: 'Pop', palette: ['#f7971e', '#ffd200'] },
  { id: 't3', kind: 'track', title: 'Slow Motion', artist: 'Paper Moon', album: 'Blue Hour', albumId: 'a4', trackNo: 3, durationMs: 241000, year: 2022, genre: 'R&B', palette: ['#2193b0', '#6dd5ed'] },
  { id: 't4', kind: 'track', title: 'Hold Me Tight', artist: 'Orbit Girls', album: 'Glass Garden', albumId: 'a8', trackNo: 1, durationMs: 185000, year: 2026, genre: 'K-Pop', palette: ['#ee9ca7', '#ffdde1'] },
  { id: 't5', kind: 'track', title: '골목', artist: 'MC Ondo', album: 'Concrete Poems', albumId: 'a7', trackNo: 4, durationMs: 203000, year: 2025, genre: 'Hip-hop', palette: ['#434343', '#000000'] },
  { id: 't6', kind: 'track', title: 'Feedback Loop', artist: 'Noise Garden', album: 'Velvet Static', albumId: 'a6', trackNo: 2, durationMs: 322000, year: 2024, genre: 'Shoegaze', palette: ['#c33764', '#1d2671'] },
  // 앨범 수록곡 샘플
  ...([
    ['a2', '새벽서점', '밤의 도시', ['#0f2027', '#2c5364'], 2023, 'K-Indie', [[1, '프롤로그', 92000], [3, '가로등 아래', 236000], [4, '밤의 도시', 268000], [5, '돌아오는 길', 251000]]],
    ['c1', '빈 필하모닉', 'Beethoven: Symphony No. 9', ['#3a2a1a', '#c9a227'], 1979, 'Classical', [[1, 'I. Allegro ma non troppo, un poco maestoso', 1002000], [2, 'II. Molto vivace', 702000], [3, 'III. Adagio molto e cantabile', 1010000], [4, 'IV. Presto – "O Freunde, nicht diese Töne!"', 1490000]]],
    ['j1', '(샘플) 재즈 퀸텟', 'Midnight Standards', ['#1a2a6c', '#b21f1f'], 1959, 'Jazz', [[1, 'So Late', 562000], [2, 'Blue Corner', 571000], [3, 'Modal Walk', 335000], [4, 'Last Call', 418000]]],
  ] as const).flatMap(([albumId, artist, album, palette, year, genre, tracks]) => tracks.map(([no, title, ms]): MusicItem => ({
    id: `${albumId}-t${no}`, kind: 'track', title, artist, album, albumId, trackNo: no, durationMs: ms, year, genre, palette: [...palette] as [string, string],
  }))),
];

export const USERS: User[] = [
  { id: 'u1', name: '디깅왕', handle: 'digking', provider: 'naver', bio: '인디 · 슈게이징 위주로 듣습니다' },
  { id: 'u2', name: '바이닐', handle: 'vinyl_lee', provider: 'google', bio: 'LP로 듣는 사람' },
  { id: 'u3', name: '새벽감성', handle: 'dawn', provider: 'google', bio: '밤에 듣기 좋은 음악' },
  { id: 'u4', name: '힙합러버', handle: 'hiphop4ever', provider: 'naver' },
];

const day = 24 * 60 * 60 * 1000;
const now = Date.now();
let n = 0;
const r = (userId: string, itemId: string, score: number, comment: string, daysAgo: number): Rating => ({
  id: `seed${++n}`, userId, itemId, score, comment, createdAt: now - daysAgo * day,
});

export const SEED_RATINGS: Rating[] = [
  r('u1', 'a6', 4.5, '벽처럼 쌓인 기타 소리 속에 멜로디가 숨어 있다', 1),
  r('u1', 'a2', 4.0, '새벽 2시에 들어야 완성되는 앨범', 3),
  r('u1', 't1', 5.0, '올해 가장 많이 돌려 들은 곡', 4),
  r('u1', 'a7', 3.5, '가사는 좋은데 비트가 아쉽다', 6),
  r('u2', 'c1', 5.0, '4악장 합창 들어가는 순간 소름. 녹음도 따뜻하다', 0),
  r('u1', 'c2', 4.5, '아리아로 돌아오는 마지막에 늘 울컥', 2),
  r('u2', 'j1', 5.0, '모달 재즈 입문은 무조건 이거', 1),
  r('u4', 'j2', 4.0, '샘플링 원곡 찾다가 빠진 앨범', 3),
  r('u1', 'a2-t3', 4.5, '앨범의 하이라이트', 3),
  r('u3', 'a2-t3', 5.0, '', 0),
  r('u3', 'a2-t4', 4.0, '', 0),
  r('u1', 'a2-t1', 3.0, '', 3),
  r('u3', 't1', 4.5, '', 0),
  r('u2', 'c1-t4', 5.0, '합창 들어오는 순간', 0),
  r('u2', 'c1-t3', 4.5, '', 0),
  r('u2', 'c1-t1', 4.0, '', 0),
  r('u2', 'c1-t2', 3.5, '', 0),
  r('u1', 'c1-t3', 5.0, '3악장이 진짜다', 2),
  r('u2', 'j1-t1', 5.0, '', 1),
  r('u2', 'j1-t2', 4.0, '', 1),
  r('u4', 'j1-t3', 3.5, '', 2),
  r('u2', 'a4', 4.5, 'LP로 들으면 베이스가 살아난다', 1),
  r('u2', 'a3', 3.0, '타이틀곡만 기억에 남음', 2),
  r('u2', 't3', 4.0, '드라이브할 때 무조건', 5),
  r('u2', 'a5', 4.0, '앨범 전체가 하나의 사계절', 8),
  r('u3', 'a2', 5.0, '인생 앨범. 말이 필요 없음', 0),
  r('u3', 't2', 3.5, '여름 끝자락 느낌', 2),
  r('u3', 'a8', 2.5, '무난하지만 새로움은 없다', 3),
  r('u3', 'a1', 4.0, '첫 트랙부터 끝까지 꿈꾸는 기분', 7),
  r('u4', 'a7', 4.5, '올해 국힙 최고작 후보', 0),
  r('u4', 't5', 4.0, '훅이 계속 맴돈다', 1),
  r('u4', 't4', 1.5, '내 취향은 아니었다', 4),
  r('u4', 'a6', 3.0, '좀 시끄럽지만 묘하게 끌림', 9),
];
