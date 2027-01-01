-- Phase 7-2: アプリの中のお知らせ（通知と同じ内容）。30日で消える
create table public.notices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  -- 文に選手の名前が入るので、選手の情報を消すと一緒に消す
  player_id uuid not null references public.players (id) on delete cascade,
  title text not null,
  body text not null,
  url text not null check (url like '/%' and url not like '//%'),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index on public.notices (user_id, created_at desc);
create index on public.notices (player_id);

revoke all on public.notices from anon, authenticated;
grant select on public.notices to authenticated;
grant all on public.notices to service_role;
alter table public.notices enable row level security;

-- 担当や保護者から外れた後は、前のお知らせも見せない
create policy "本人が閲覧" on public.notices
  for select to authenticated using (
    user_id = (select auth.uid()) and private.can_view_player(player_id)
  );

create function public.mark_notices_read(p_ids uuid[]) returns void
language sql security definer set search_path = '' as $$
  update public.notices set read_at = now()
  where id = any (p_ids) and user_id = auth.uid() and read_at is null;
$$;
revoke all on function public.mark_notices_read(uuid[]) from public, anon, authenticated;
grant execute on function public.mark_notices_read(uuid[]) to authenticated;

-- 毎日 3:40（日本時間）
select cron.schedule('purge-old-notices', '40 18 * * *',
  $$delete from public.notices where created_at < now() - interval '30 days'$$);
