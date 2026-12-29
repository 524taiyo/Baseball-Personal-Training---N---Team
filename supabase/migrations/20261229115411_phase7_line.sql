-- Phase 7-2: LINEでも通知を受け取る人の、アカウントとLINEのつながり
-- サーバー（service_role）だけが読み書きする。LINEで届いた文章は保存しない
create table public.line_links (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  -- LINEが、この公式アカウントのために付けた番号。同じLINEを複数のアカウントで使ってもよい
  line_user_id text not null check (line_user_id ~ '^U[0-9a-f]{32}$'),
  created_at timestamptz not null default now()
);
create index on public.line_links (line_user_id);

revoke all on public.line_links from anon, authenticated;
grant all on public.line_links to service_role;
alter table public.line_links enable row level security;
