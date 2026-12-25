-- Phase 2: 利用者・選手・配信。権限はすべてこのファイルのRLSと関数で強制する。

create extension if not exists btree_gist with schema extensions;
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

create type public.app_role as enum ('admin', 'coach', 'guardian');
create type public.menu_category as enum ('technical', 'physical');
create type public.throwing_hand as enum ('right', 'left');
create type public.batting_side as enum ('right', 'left', 'both');
-- owner: 最初の管理者兼コーチ。画面からは発行できず、SQLでのみ作る
create type public.invitation_kind as enum ('owner', 'coach', 'guardian', 'password_reset');

-- ---------- テーブル ----------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 50),
  created_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.app_role not null,
  primary key (user_id, role)
);

create table public.players (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 50),
  positions text[] not null check (cardinality(positions) between 1 and 10),
  throws public.throwing_hand not null,
  bats public.batting_side not null,
  height_cm numeric(4, 1) not null check (height_cm between 100 and 220),
  weight_kg numeric(4, 1) not null check (weight_kg between 15 and 150),
  current_speed_kmh numeric(4, 1) not null check (current_speed_kmh between 30 and 170),
  target_speed_kmh numeric(4, 1) not null check (target_speed_kmh between 30 and 170),
  injury_notes text not null default '' check (char_length(injury_notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.guardian_players (
  guardian_id uuid not null references public.profiles (id) on delete cascade,
  player_id uuid not null references public.players (id) on delete cascade,
  primary key (guardian_id, player_id)
);
create index on public.guardian_players (player_id);

create table public.coach_players (
  coach_id uuid not null references public.profiles (id) on delete cascade,
  player_id uuid not null references public.players (id) on delete cascade,
  primary key (coach_id, player_id)
);
create index on public.coach_players (player_id);

create table public.player_issues (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players (id) on delete cascade,
  category public.menu_category not null,
  description text not null check (char_length(btrim(description)) between 1 and 200),
  created_at timestamptz not null default now()
);
create index on public.player_issues (player_id);

create table public.training_menus (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(btrim(name)) between 1 and 100),
  category public.menu_category not null,
  purpose text not null,
  instructions text[] not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.training_assignments (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players (id) on delete cascade,
  coach_id uuid references public.profiles (id) on delete set null,
  start_date date not null,
  end_date date not null,
  comment text not null default '' check (char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  canceled_at timestamptz,
  constraint assignment_length check (end_date in (start_date + 6, start_date + 13)),
  -- 同時に配信されても、期間の重複をDBで防ぐ
  constraint assignment_no_overlap exclude using gist (
    player_id with =,
    daterange(start_date, end_date, '[]') with &&
  ) where (canceled_at is null)
);
create index on public.training_assignments (player_id, start_date);
create index on public.training_assignments (coach_id);

create table public.training_assignment_items (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.training_assignments (id) on delete cascade,
  menu_id uuid not null references public.training_menus (id),
  position smallint not null,
  unique (assignment_id, menu_id)
);
create index on public.training_assignment_items (menu_id);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  -- リンクに入る値そのものは保存せず、ハッシュだけを持つ
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  kind public.invitation_kind not null,
  player_id uuid references public.players (id) on delete cascade,
  target_user_id uuid references public.profiles (id) on delete cascade,
  created_by uuid references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz,
  used_by uuid references public.profiles (id) on delete set null,
  constraint invitation_target check (
    (kind = 'guardian') = (player_id is not null)
    and (kind = 'password_reset') = (target_user_id is not null)
  )
);
create index on public.invitations (player_id);
create index on public.invitations (target_user_id);
create index on public.invitations (created_by);
create index on public.invitations (used_by);

-- ---------- 権限の判定 ----------
-- security definer: 判定に使う表自体のRLSで循環しないようにする

create function private.has_role(p_role public.app_role) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.user_roles where user_id = (select auth.uid()) and role = p_role
  );
$$;

create function private.coaches_player(p_player_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.has_role('coach') and exists (
    select 1 from public.coach_players
    where coach_id = (select auth.uid()) and player_id = p_player_id
  );
$$;

create function private.guards_player(p_player_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.has_role('guardian') and exists (
    select 1 from public.guardian_players
    where guardian_id = (select auth.uid()) and player_id = p_player_id
  );
$$;

create function private.can_view_player(p_player_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.has_role('admin')
    or private.coaches_player(p_player_id)
    or private.guards_player(p_player_id);
$$;

-- 担当コーチとその選手の保護者は、互いの名前を見られる
create function private.shares_player_with(p_user_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.guardian_players g
    join public.coach_players c on c.player_id = g.player_id
    where (g.guardian_id = p_user_id and c.coach_id = (select auth.uid()))
       or (c.coach_id = p_user_id and g.guardian_id = (select auth.uid()))
  );
$$;

create function private.today_in_tokyo() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'Asia/Tokyo')::date;
$$;

revoke all on all functions in schema private from public;
grant execute on all functions in schema private to authenticated, service_role;

create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function private.touch_updated_at() from public;

create trigger players_touch before update on public.players
  for each row execute function private.touch_updated_at();
create trigger training_menus_touch before update on public.training_menus
  for each row execute function private.touch_updated_at();

-- ---------- テーブル権限（必要な操作だけを許可） ----------

revoke all on all tables in schema public from anon, authenticated;

grant select on
  public.profiles, public.user_roles, public.players, public.guardian_players,
  public.coach_players, public.player_issues, public.training_menus,
  public.training_assignments, public.training_assignment_items
to authenticated;

grant update (
  name, positions, throws, bats, height_cm, weight_kg,
  current_speed_kmh, target_speed_kmh, injury_notes
) on public.players to authenticated;
grant insert (player_id, category, description), delete on public.player_issues to authenticated;
grant update (category, description) on public.player_issues to authenticated;
grant insert (player_id, coach_id, start_date, end_date, comment)
  on public.training_assignments to authenticated;
grant update (canceled_at) on public.training_assignments to authenticated;
grant insert (assignment_id, menu_id, position)
  on public.training_assignment_items to authenticated;

grant all on all tables in schema public to service_role;

-- ---------- RLS ----------

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.players enable row level security;
alter table public.guardian_players enable row level security;
alter table public.coach_players enable row level security;
alter table public.player_issues enable row level security;
alter table public.training_menus enable row level security;
alter table public.training_assignments enable row level security;
alter table public.training_assignment_items enable row level security;
-- invitations はポリシーを作らない。利用者は直接読み書きできず、下の関数だけが扱う
alter table public.invitations enable row level security;

create policy "本人・管理者・同じ選手に関わる人が閲覧" on public.profiles
  for select to authenticated using (
    id = (select auth.uid())
    or (select private.has_role('admin'))
    or private.shares_player_with(id)
  );

create policy "本人と管理者が閲覧" on public.user_roles
  for select to authenticated using (
    user_id = (select auth.uid()) or (select private.has_role('admin'))
  );

create policy "関係者が閲覧" on public.players
  for select to authenticated using (private.can_view_player(id));
create policy "担当コーチと保護者が編集" on public.players
  for update to authenticated
  using (private.coaches_player(id) or private.guards_player(id))
  with check (private.coaches_player(id) or private.guards_player(id));

create policy "関係者が閲覧" on public.guardian_players
  for select to authenticated using (private.can_view_player(player_id));
create policy "関係者が閲覧" on public.coach_players
  for select to authenticated using (private.can_view_player(player_id));

create policy "関係者が閲覧" on public.player_issues
  for select to authenticated using (private.can_view_player(player_id));
create policy "担当コーチが追加" on public.player_issues
  for insert to authenticated with check (private.coaches_player(player_id));
create policy "担当コーチが編集" on public.player_issues
  for update to authenticated
  using (private.coaches_player(player_id)) with check (private.coaches_player(player_id));
create policy "担当コーチが削除" on public.player_issues
  for delete to authenticated using (private.coaches_player(player_id));

-- 保護者には、自分の子に配信されたメニューだけを見せる。取り消した配信は見せない
create policy "関係者が閲覧" on public.training_assignments
  for select to authenticated using (
    (select private.has_role('admin'))
    or private.coaches_player(player_id)
    or (canceled_at is null and private.guards_player(player_id))
  );
create policy "担当コーチが配信" on public.training_assignments
  for insert to authenticated with check (
    coach_id = (select auth.uid())
    and private.coaches_player(player_id)
    and start_date >= private.today_in_tokyo()
  );
create policy "担当コーチが取り消し" on public.training_assignments
  for update to authenticated
  using (canceled_at is null and private.coaches_player(player_id))
  with check (canceled_at is not null and private.coaches_player(player_id));

create policy "配信を見られる人が閲覧" on public.training_assignment_items
  for select to authenticated using (
    exists (select 1 from public.training_assignments a where a.id = assignment_id)
  );
create policy "配信したコーチが追加" on public.training_assignment_items
  for insert to authenticated with check (
    exists (
      select 1 from public.training_assignments a
      where a.id = assignment_id
        and a.coach_id = (select auth.uid())
        and a.canceled_at is null
        and private.coaches_player(a.player_id)
    )
  );

create policy "管理者・コーチ・配信された保護者が閲覧" on public.training_menus
  for select to authenticated using (
    (select private.has_role('admin'))
    or (select private.has_role('coach'))
    or exists (select 1 from public.training_assignment_items i where i.menu_id = training_menus.id)
  );

-- ---------- 複数の表をまとめて更新する処理 ----------

create function public.create_player(
  p_name text,
  p_positions text[],
  p_throws public.throwing_hand,
  p_bats public.batting_side,
  p_height_cm numeric,
  p_weight_kg numeric,
  p_current_speed_kmh numeric,
  p_target_speed_kmh numeric,
  p_injury_notes text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_player_id uuid;
begin
  if not private.has_role('coach') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into public.players (
    name, positions, throws, bats, height_cm, weight_kg,
    current_speed_kmh, target_speed_kmh, injury_notes
  ) values (
    btrim(p_name), p_positions, p_throws, p_bats, p_height_cm, p_weight_kg,
    p_current_speed_kmh, p_target_speed_kmh, btrim(p_injury_notes)
  ) returning id into v_player_id;
  insert into public.coach_players (coach_id, player_id) values (auth.uid(), v_player_id);
  return v_player_id;
end;
$$;

-- security invoker: 書き込みの可否は上のRLSで判定する
create function public.create_assignment(
  p_player_id uuid,
  p_menu_ids uuid[],
  p_start_date date,
  p_weeks integer,
  p_comment text
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_assignment_id uuid;
begin
  if coalesce(cardinality(p_menu_ids), 0) = 0 or p_weeks not in (1, 2) then
    raise exception 'invalid assignment' using errcode = '22023';
  end if;
  insert into public.training_assignments (player_id, coach_id, start_date, end_date, comment)
  values (p_player_id, auth.uid(), p_start_date, p_start_date + p_weeks * 7 - 1, btrim(p_comment))
  returning id into v_assignment_id;
  insert into public.training_assignment_items (assignment_id, menu_id, position)
  select v_assignment_id, menu_id, ordinality
  from unnest(p_menu_ids) with ordinality as t (menu_id, ordinality);
  return v_assignment_id;
end;
$$;

create function public.create_invitation(
  p_token_hash text,
  p_kind public.invitation_kind,
  p_player_id uuid default null,
  p_target_user_id uuid default null
) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  v_admin boolean := private.has_role('admin');
  v_allowed boolean;
  v_expires_at timestamptz := now() + interval '7 days';
begin
  if p_kind = 'coach' then
    v_allowed := v_admin;
  elsif p_kind = 'guardian' then
    v_allowed := v_admin or private.coaches_player(p_player_id);
  elsif p_kind = 'password_reset' then
    v_expires_at := now() + interval '1 day';
    -- コーチが再設定できるのは、担当選手だけの保護者に限る。
    -- 管理者・コーチを兼ねる人や、他のコーチの選手も持つ保護者は管理者が対応する
    v_allowed := v_admin or (
      private.has_role('coach')
      and exists (select 1 from public.guardian_players where guardian_id = p_target_user_id)
      and not exists (
        select 1 from public.user_roles where user_id = p_target_user_id and role <> 'guardian'
      )
      and not exists (
        select 1 from public.guardian_players
        where guardian_id = p_target_user_id and not private.coaches_player(player_id)
      )
    );
  else
    v_allowed := false;
  end if;
  if v_allowed is not true then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  insert into public.invitations
    (token_hash, kind, player_id, target_user_id, created_by, expires_at)
  values (p_token_hash, p_kind, p_player_id, p_target_user_id, auth.uid(), v_expires_at);
  return v_expires_at;
end;
$$;

-- 以下2つはサーバー専用。1つのリンクが2回使われないよう、行をロックして消費する

create function public.accept_invitation(
  p_token_hash text,
  p_user_id uuid,
  p_display_name text default null
) returns public.invitation_kind
language plpgsql security definer set search_path = '' as $$
declare
  v_invitation public.invitations;
begin
  select * into v_invitation from public.invitations
  where token_hash = p_token_hash and kind <> 'password_reset'
    and used_at is null and expires_at > now()
  for update;
  if not found then
    raise exception 'invalid invitation' using errcode = 'P0002';
  end if;

  if p_display_name is not null then
    insert into public.profiles (id, display_name) values (p_user_id, btrim(p_display_name));
  end if;

  insert into public.user_roles (user_id, role)
  select p_user_id, r from unnest(case v_invitation.kind
    when 'owner' then array['admin', 'coach']
    when 'coach' then array['coach']
    else array['guardian']
  end::public.app_role[]) as r
  on conflict do nothing;

  if v_invitation.kind = 'guardian' then
    insert into public.guardian_players (guardian_id, player_id)
    values (p_user_id, v_invitation.player_id)
    on conflict do nothing;
  end if;

  update public.invitations set used_at = now(), used_by = p_user_id where id = v_invitation.id;
  return v_invitation.kind;
end;
$$;

create function public.consume_password_reset(p_token_hash text) returns uuid
language sql security definer set search_path = '' as $$
  update public.invitations set used_at = now(), used_by = target_user_id
  where token_hash = p_token_hash and kind = 'password_reset'
    and used_at is null and expires_at > now()
  returning target_user_id;
$$;

revoke all on function
  public.create_player(text, text[], public.throwing_hand, public.batting_side,
    numeric, numeric, numeric, numeric, text),
  public.create_assignment(uuid, uuid[], date, integer, text),
  public.create_invitation(text, public.invitation_kind, uuid, uuid),
  public.accept_invitation(text, uuid, text),
  public.consume_password_reset(text)
from public, anon, authenticated;
grant execute on function
  public.create_player(text, text[], public.throwing_hand, public.batting_side,
    numeric, numeric, numeric, numeric, text),
  public.create_assignment(uuid, uuid[], date, integer, text),
  public.create_invitation(text, public.invitation_kind, uuid, uuid)
to authenticated;
grant execute on function
  public.accept_invitation(text, uuid, text),
  public.consume_password_reset(text)
to service_role;
