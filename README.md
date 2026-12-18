# 뮤직피디아 (프로토타입)

앨범·곡에 0.5 단위 별점과 한줄평을 남기고, 내 아카이브를 쌓고, 다른 사람 아카이브를 디깅하는 앱.

## 지금 들어 있는 것
- 아이디·비밀번호 가입/로그인 (이메일 확인 없음)
- 홈: 평균 별점 높은 앨범·곡, 최신 한줄평 피드
- 검색·평가: MusicBrainz + iTunes 실시간 검색, Cover Art Archive / iTunes 앨범 표지 (재생 기능 없음)
- 상세: 커버, 평균 별점과 분포, 0.5점 별점 입력(별 왼쪽 절반 = .5), 100자 한줄평, 다른 사람 한줄평
- 클래식 음반: 작곡가 · 작품 · 지휘 · 연주 · 레이블 표시
- 디깅: 다른 사용자 카드, "같이 들은" 개수
- 내 아카이브 / 남의 아카이브: 통계, 별점 분포, 앨범·곡 필터, 최신순/별점순, 그리드/리스트

## 두 가지 모드
- **공유 모드 (Supabase)**: `.env`에 Supabase 주소와 anon key가 있으면 가입·평가가 서버에 저장되고 모두에게 보입니다.
- **체험 모드**: 키가 없으면 기기 안에만 저장되고 샘플 사용자/평가가 보입니다.

## Supabase 설정 (한 번만)
1. supabase.com 가입 → New project (무료 플랜)
2. SQL Editor → `supabase/schema.sql` 붙여넣고 Run
3. Authentication → Sign In / Providers → Email → **Confirm email 끄기**
4. Project Settings → API의 Project URL, anon public key를 `.env` (또는 GitHub Actions secrets `SUPABASE_URL`, `SUPABASE_ANON_KEY`)에 넣기

## 기술 구성 (제안)
- 앱: Expo (React Native) + TypeScript — iOS/Android/웹 한 코드
- 서버: Supabase (Postgres + 인증). 스키마 초안: `supabase/schema.sql`
- 로그인: 아이디를 내부용 이메일(`아이디@users.musicpedia.app`)로 바꿔 Supabase 이메일 인증에 태움. 소셜 로그인은 나중에 추가 가능
- 음악 데이터: MusicBrainz + Cover Art Archive(무료, 클래식 작품/지휘자 구조 좋음) 기본,
  최신 발매 보강용 Apple Music API(개발자 계정 연 $99) 또는 Discogs.
  Spotify API는 2026년 2월부터 신규 앱이 테스트 사용자 5명으로 제한돼 주 데이터원으로 부적합.

## 실행
```bash
npm install
npx expo start        # 휴대폰 Expo Go 앱으로 QR 스캔
npx expo export --platform web --output-dir dist   # 웹 미리보기 빌드
```

## 웹 배포
`.github/workflows/web.yml`이 main에 올릴 때마다 GitHub Pages로 배포합니다 (저장소 Settings → Pages → Source: GitHub Actions).
무료 GitHub 계정은 공개 저장소에서만 Pages가 됩니다.

## 다음 단계
- 클래식: MusicBrainz work/performer 관계로 작곡가·지휘자·오케스트라 자동 채우기, 같은 작품 녹음 비교
- 팔로우, 프로필 편집, 신고
- 화면 이동을 Expo Router로 전환, 앱스토어 빌드(EAS)
