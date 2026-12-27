-- Phase 7-2: 選手ごとに、担当コーチの分野を決める。選手が受ける分野は、担当の分野の合計になる。

-- コーチが自分で登録した選手は、管理者が絞るまで全分野になる
alter table public.coach_players
  add column areas public.menu_area[] not null
    default array['pitching', 'conditioning', 'batting', 'fielding']::public.menu_area[],
  add constraint coach_areas check (
    cardinality(areas) between 1 and 4 and array_position(areas, null) is null
  );

-- 重複を除き、決まった順に並べる
create function private.sort_areas(p_areas public.menu_area[]) returns public.menu_area[]
language sql immutable set search_path = '' as $$
  select array(select distinct a from unnest(p_areas) as t (a) order by a);
$$;
revoke all on function private.sort_areas(public.menu_area[]) from public;

-- 使えるメニューで、担当の分野が1つでも合えば配信できる
-- security definer: training_menus の閲覧ポリシーとの循環を避ける
create function private.can_assign_menu(p_player_id uuid, p_menu_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.training_menus m
    join public.coach_players c on c.areas && m.areas
    where m.id = p_menu_id
      and m.archived_at is null
      and c.player_id = p_player_id
      and c.coach_id = (select auth.uid())
  );
$$;
revoke all on function private.can_assign_menu(uuid, uuid) from public;
grant execute on function private.can_assign_menu(uuid, uuid) to authenticated, service_role;

alter policy "配信したコーチが追加" on public.training_assignment_items with check (
  exists (
    select 1 from public.training_assignments a
    where a.id = assignment_id
      and a.coach_id = (select auth.uid())
      and a.canceled_at is null
      and private.coaches_player(a.player_id)
      and private.can_assign_menu(a.player_id, menu_id)
  )
);
drop function private.menu_is_active(uuid);

-- 担当の追加と、分野の変更（管理者だけ）
drop function public.add_player_coach(uuid, uuid);
create function public.set_player_coach(
  p_player_id uuid, p_coach_id uuid, p_areas public.menu_area[]
) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role('admin') or not exists (
    select 1 from public.user_roles where user_id = p_coach_id and role = 'coach'
  ) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  perform 1 from public.players where id = p_player_id for update;
  insert into public.coach_players (coach_id, player_id, areas)
  values (p_coach_id, p_player_id, private.sort_areas(p_areas))
  on conflict (coach_id, player_id) do update set areas = excluded.areas;
end;
$$;

-- 分野を選べるのは管理者だけ。コーチ本人の登録では全分野になる
drop function public.create_player(text, uuid);
create function public.create_player(
  p_name text,
  p_coach_id uuid default null,
  p_areas public.menu_area[] default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_admin boolean := private.has_role('admin');
  v_coach_id uuid := coalesce(p_coach_id, auth.uid());
  v_player_id uuid;
begin
  if not (
    (v_admin or (v_coach_id = auth.uid() and private.has_role('coach') and p_areas is null))
    and exists (select 1 from public.user_roles where user_id = v_coach_id and role = 'coach')
  ) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into public.players (name) values (btrim(p_name)) returning id into v_player_id;
  insert into public.coach_players (coach_id, player_id) values (v_coach_id, v_player_id);
  if p_areas is not null then
    update public.coach_players set areas = private.sort_areas(p_areas)
    where player_id = v_player_id;
  end if;
  return v_player_id;
end;
$$;

revoke all on function
  public.set_player_coach(uuid, uuid, public.menu_area[]),
  public.create_player(text, uuid, public.menu_area[])
from public, anon, authenticated;
grant execute on function
  public.set_player_coach(uuid, uuid, public.menu_area[]),
  public.create_player(text, uuid, public.menu_area[])
to authenticated;
