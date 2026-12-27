-- Phase 7-1: 選手情報への同意・名前だけの登録・選手の完全な削除

-- 体格などは、保護者の同意の後に入れる
alter table public.players
  alter column positions drop not null,
  alter column throws drop not null,
  alter column bats drop not null,
  alter column height_cm drop not null,
  alter column weight_kg drop not null,
  alter column current_speed_kmh drop not null,
  alter column target_speed_kmh drop not null,
  add constraint profile_all_or_none check (
    num_nonnulls(
      positions, throws, bats, height_cm, weight_kg, current_speed_kmh, target_speed_kmh
    ) in (0, 7)
  );

create table public.player_consents (
  player_id uuid not null references public.players (id) on delete cascade,
  -- 同意した説明文の版（src/lib/consent.ts）
  version smallint not null check (version > 0),
  agreed_by uuid references public.profiles (id) on delete set null,
  agreed_at timestamptz not null default now(),
  primary key (player_id, version)
);
create index on public.player_consents (agreed_by);
revoke all on public.player_consents from anon, authenticated;
grant select on public.player_consents to authenticated;
grant all on public.player_consents to service_role;
alter table public.player_consents enable row level security;
-- 書き込みは下の関数だけが行う
create policy "関係者が閲覧" on public.player_consents
  for select to authenticated using (private.can_view_player(player_id));

create function private.has_consent(p_player_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.player_consents where player_id = p_player_id);
$$;
revoke all on function private.has_consent(uuid) from public;
grant execute on function private.has_consent(uuid) to authenticated, service_role;

create function public.give_player_consent(p_player_id uuid, p_version integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.guards_player(p_player_id) or private.is_ended(p_player_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into public.player_consents (player_id, version, agreed_by)
  values (p_player_id, p_version, auth.uid())
  on conflict do nothing;
end;
$$;

-- ---------- 同意の前に止めること ----------

-- 同意の前に直せるのは名前だけ
alter policy "担当コーチと保護者が編集" on public.players
  with check (
    (private.coaches_player(id) or private.guards_player(id))
    and (private.has_consent(id) or (positions is null and injury_notes = ''))
  );
alter policy "担当コーチが追加" on public.player_issues
  with check (private.coaches_player(player_id) and private.has_consent(player_id));
alter policy "担当コーチが編集" on public.player_issues
  with check (private.coaches_player(player_id) and private.has_consent(player_id));
alter policy "担当コーチが配信" on public.training_assignments with check (
  coach_id = (select auth.uid())
  and private.coaches_player(player_id)
  and private.has_consent(player_id)
  and not private.is_ended(player_id)
  and start_date >= private.today_in_tokyo()
);

create or replace function private.can_submit(p_player_id uuid, p_menu_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.guards_player(p_player_id)
    and private.has_consent(p_player_id)
    and not private.is_ended(p_player_id)
    and exists (
      select 1
      from public.training_assignments a
      join public.training_assignment_items i on i.assignment_id = a.id
      where a.player_id = p_player_id
        and i.menu_id = p_menu_id
        and a.canceled_at is null
        and private.today_in_tokyo() between a.start_date and a.end_date
    );
$$;

create or replace function private.can_add_photo(p_player_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.can_view_photos(p_player_id)
    and private.has_consent(p_player_id)
    and not private.is_ended(p_player_id)
    and exists (
      select 1 from public.photo_consents
      where player_id = p_player_id and withdrawn_at is null
    );
$$;

-- ---------- 名前だけの登録 ----------

drop function public.create_player(text, text[], public.throwing_hand, public.batting_side,
  numeric, numeric, numeric, numeric, text);
-- コーチは自分の担当として、管理者は担当コーチを選んで登録する
create function public.create_player(p_name text, p_coach_id uuid default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_coach_id uuid := coalesce(p_coach_id, auth.uid());
  v_player_id uuid;
begin
  if not (
    (private.has_role('admin') or (v_coach_id = auth.uid() and private.has_role('coach')))
    and exists (select 1 from public.user_roles where user_id = v_coach_id and role = 'coach')
  ) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into public.players (name) values (btrim(p_name)) returning id into v_player_id;
  insert into public.coach_players (coach_id, player_id) values (v_coach_id, v_player_id);
  return v_player_id;
end;
$$;

-- ---------- 選手の完全な削除 ----------

-- 選手と、ほかに関わる選手のいない保護者のアカウントを消す
create function private.remove_players(p_player_ids uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_guardians uuid[];
begin
  select array_agg(distinct guardian_id) into v_guardians
  from public.guardian_players where player_id = any (p_player_ids);
  delete from public.players where id = any (p_player_ids);
  delete from auth.users u where u.id = any (v_guardians)
    and not exists (select 1 from public.guardian_players g where g.guardian_id = u.id)
    and not exists (
      select 1 from public.user_roles r where r.user_id = u.id and r.role <> 'guardian'
    );
end;
$$;

create or replace function private.purge_ended_players() returns void
language sql security definer set search_path = '' as $$
  -- 写真・動画のファイルが残っている選手は、消し残しに気付けるよう対象にしない
  select private.remove_players(array(
    select id from public.players
    where ended_at < now() - interval '1 year'
      and not private.files_remain(id, array['photos', 'submissions'])
  ));
$$;
revoke all on function private.remove_players(uuid[]), private.purge_ended_players() from public;

-- 管理者が、消す前に新しい写真・動画・配信を止める
create function public.stop_player(p_player_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role('admin') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.players set ended_at = coalesce(ended_at, now()) where id = p_player_id;
  if not found then
    raise exception 'not found' using errcode = 'P0002';
  end if;
end;
$$;

-- ファイルは先にアプリが消す。1つでも残っていれば止める
create function public.delete_player(p_player_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role('admin') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if not private.is_ended(p_player_id) then
    raise exception 'not stopped' using errcode = '55000';
  end if;
  if private.files_remain(p_player_id, array['photos', 'submissions']) then
    raise exception 'files remain' using errcode = '55000';
  end if;
  perform private.remove_players(array[p_player_id]);
end;
$$;

revoke all on function
  public.give_player_consent(uuid, integer), public.create_player(text, uuid),
  public.stop_player(uuid), public.delete_player(uuid)
from public, anon, authenticated;
grant execute on function
  public.give_player_consent(uuid, integer), public.create_player(text, uuid),
  public.stop_player(uuid), public.delete_player(uuid)
to authenticated;
