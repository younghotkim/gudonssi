-- 그돈씨 Supabase 스키마 + RLS
-- 적용: Supabase 대시보드 → SQL Editor 에 붙여넣고 실행.
-- 식별: Supabase 익명 인증(auth.uid()) 기준으로 행 격리. (토스 식별키 연동은 향후 toss_key 컬럼으로 업그레이드)
--
-- 사전: Authentication → Providers 에서 "Anonymous sign-ins" 활성화 필요.

-- 고민함 아이템 ----------------------------------------------------------------
create table if not exists public.wish_items (
  id               text primary key,
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  url              text not null,
  shop             text not null default 'unknown',
  title            text not null default '',
  price            integer not null default 0,
  image_url        text,
  status           text not null default 'thinking',
  created_at       bigint not null,
  cooldown_ends_at bigint not null,
  decided_at       bigint,
  updated_at       bigint not null default 0,
  toss_key         text
);

create index if not exists wish_items_user_idx on public.wish_items (user_id);

alter table public.wish_items enable row level security;

drop policy if exists "own wish rows" on public.wish_items;
create policy "own wish rows" on public.wish_items
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- 무지출 체크인 ----------------------------------------------------------------
create table if not exists public.check_ins (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day     text not null,                 -- YYYY-MM-DD
  primary key (user_id, day)
);

alter table public.check_ins enable row level security;

drop policy if exists "own checkin rows" on public.check_ins;
create policy "own checkin rows" on public.check_ins
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
