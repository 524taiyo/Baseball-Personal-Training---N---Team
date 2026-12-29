-- Phase 7-2: コーチと保護者・選手の連絡（コーチごとに1対1）
-- 読めるのは、相手のコーチ・その選手の保護者・管理者。ほかの担当コーチは読めない。
-- 送信と既読は、下の関数だけで行う。選手の情報を消すと、一緒に消える

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players (id) on delete cascade,
  coach_id uuid not null references public.profiles (id) on delete cascade,
  from_coach boolean not null,
  sender_id uuid references public.profiles (id) on delete set null,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index on public.messages (player_id, coach_id, created_at desc);
create index on public.messages (coach_id) where read_at is null;
create index on public.messages (sender_id);

revoke all on public.messages from anon, authenticated;
grant select on public.messages to authenticated;
grant all on public.messages to service_role;
alter table public.messages enable row level security;

create policy "相手のコーチ・保護者・管理者が閲覧" on public.messages
  for select to authenticated using (
    (select private.has_role('admin'))
    or private.guards_player(player_id)
    or (coach_id = (select auth.uid()) and private.coaches_player(player_id))
  );

create function public.send_message(p_player_id uuid, p_coach_id uuid, p_body text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_from_coach boolean := p_coach_id = auth.uid();
begin
  if not (case when v_from_coach
      then private.coaches_player(p_player_id) else private.guards_player(p_player_id) end)
    or not exists (
      select 1 from public.coach_players
      where player_id = p_player_id and coach_id = p_coach_id
    )
    or not private.has_consent(p_player_id)
    or private.is_ended(p_player_id)
  then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into public.messages (player_id, coach_id, from_coach, sender_id, body)
  values (p_player_id, p_coach_id, v_from_coach, auth.uid(), btrim(p_body));
end;
$$;

-- 相手から届いた分だけを既読にする。管理者が見ても既読にならない
create function public.mark_messages_read(
  p_player_id uuid, p_coach_id uuid, p_until timestamptz
) returns void
language sql security definer set search_path = '' as $$
  update public.messages set read_at = now()
  where player_id = p_player_id
    and coach_id = p_coach_id
    and created_at <= p_until
    and read_at is null
    and case when p_coach_id = auth.uid()
      then not from_coach and private.coaches_player(p_player_id)
      else from_coach and private.guards_player(p_player_id) end;
$$;

-- 選手の連絡を、相手のコーチごとにまとめる。見える範囲は表のポリシーで決まる
create function public.message_threads(p_player_id uuid)
returns table (coach_id uuid, coach_name text, unread_from_coach bigint, last_at timestamptz)
language sql stable security invoker set search_path = '' as $$
  select m.coach_id, p.display_name,
    count(*) filter (where m.from_coach and m.read_at is null), max(m.created_at)
  from public.messages m
  left join public.profiles p on p.id = m.coach_id
  where m.player_id = p_player_id
  group by m.coach_id, p.display_name;
$$;

revoke all on function
  public.send_message(uuid, uuid, text),
  public.mark_messages_read(uuid, uuid, timestamptz),
  public.message_threads(uuid)
from public, anon, authenticated;
grant execute on function
  public.send_message(uuid, uuid, text),
  public.mark_messages_read(uuid, uuid, timestamptz),
  public.message_threads(uuid)
to authenticated;
