-- 뮤직피디아 Supabase 스키마
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣고 Run.
-- 그리고 Authentication → Sign In / Providers → Email 에서 "Confirm email" 을 꺼주세요 (아이디·비밀번호 가입용).

create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  handle text unique not null check (handle ~ '^[a-z0-9_]{3,20}$'),
  name text not null,
  bio text,
  created_at timestamptz default now()
);

-- 가입하면 자동으로 프로필 생성 (아이디는 가입 때 넘긴 handle)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, handle, name)
  values (new.id, new.raw_user_meta_data->>'handle', coalesce(new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'handle'));
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- 앨범/곡 캐시. id 예: mb-rg-<MusicBrainz id>, it-al-<iTunes id>
create table if not exists music_items (
  id text primary key,
  kind text not null check (kind in ('album','track')),
  mbid uuid,
  title text not null,
  artist text not null,
  year int,
  album text,
  album_id text,      -- 곡이면 수록 앨범 id
  track_no int, disc int, duration_ms int,
  genre text,
  cover_url text,
  palette jsonb,
  -- 클래식: 같은 작품의 여러 녹음 비교용
  composer text, work text, conductor text, orchestra text, label text,
  created_at timestamptz default now()
);

create table if not exists ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  item_id text not null references music_items(id) on delete cascade,
  score numeric(2,1) not null check (score between 0.5 and 5 and score * 2 = floor(score * 2)),
  comment text check (char_length(comment) <= 100),
  created_at timestamptz default now(),
  unique (user_id, item_id)
);
create index if not exists ratings_item on ratings (item_id);
create index if not exists ratings_user on ratings (user_id, created_at desc);

-- 보안 규칙: 읽기는 누구나, 쓰기는 본인 것만
alter table profiles enable row level security;
alter table music_items enable row level security;
alter table ratings enable row level security;
create policy "profiles readable" on profiles for select using (true);
create policy "own profile update" on profiles for update using (auth.uid() = id);
create policy "items readable" on music_items for select using (true);
create policy "items insert by members" on music_items for insert to authenticated with check (true);
create policy "items update by members" on music_items for update to authenticated using (true);
create policy "ratings readable" on ratings for select using (true);
create policy "own ratings insert" on ratings for insert with check (auth.uid() = user_id);
create policy "own ratings update" on ratings for update using (auth.uid() = user_id);
create policy "own ratings delete" on ratings for delete using (auth.uid() = user_id);

-- (이미 위 스키마를 적용했다면 아래만 실행하면 됩니다)
alter table music_items add column if not exists album_id text;
alter table music_items add column if not exists track_no int;
alter table music_items add column if not exists disc int;
alter table music_items add column if not exists duration_ms int;
create index if not exists music_items_album on music_items (album_id);
