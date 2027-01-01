-- Phase 7-2: 球速と体重の記録。1日1件で、同じ日に直すと上書きする
create table public.player_measurements (
  player_id uuid not null references public.players (id) on delete cascade,
  measured_on date not null,
  current_speed_kmh numeric(4, 1) not null,
  weight_kg numeric(4, 1) not null,
  primary key (player_id, measured_on)
);

revoke all on public.player_measurements from anon, authenticated;
grant select, delete on public.player_measurements to authenticated;
grant all on public.player_measurements to service_role;
alter table public.player_measurements enable row level security;

-- 書き込みは下の関数だけが行う
create policy "関係者が閲覧" on public.player_measurements
  for select to authenticated using (private.can_view_player(player_id));
-- 入力まちがいを消せるようにする
create policy "担当コーチと保護者が削除" on public.player_measurements
  for delete to authenticated using (
    (private.coaches_player(player_id) or private.guards_player(player_id))
    and not private.is_ended(player_id)
  );

create function private.save_measurement(p_player_id uuid, p_speed numeric, p_weight numeric)
returns void language sql security definer set search_path = '' as $$
  insert into public.player_measurements (player_id, measured_on, current_speed_kmh, weight_kg)
  values (p_player_id, private.today_in_tokyo(), p_speed, p_weight)
  on conflict (player_id, measured_on)
  do update set current_speed_kmh = excluded.current_speed_kmh, weight_kg = excluded.weight_kg;
$$;

-- プロフィールで球速か体重を変えたときも記録する
create function private.log_measurement() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.current_speed_kmh is not null and new.weight_kg is not null then
    perform private.save_measurement(new.id, new.current_speed_kmh, new.weight_kg);
  end if;
  return null;
end;
$$;
create trigger players_log_insert after insert on public.players
  for each row execute function private.log_measurement();
create trigger players_log_update after update on public.players
  for each row when (
    (old.current_speed_kmh, old.weight_kg) is distinct from (new.current_speed_kmh, new.weight_kg)
  ) execute function private.log_measurement();

-- 前と同じ数字でも、測った日として残す
create function public.record_measurement(p_player_id uuid, p_speed numeric, p_weight numeric)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not (
    (private.coaches_player(p_player_id) or private.guards_player(p_player_id))
    and private.has_consent(p_player_id)
    and not private.is_ended(p_player_id)
  ) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.players set current_speed_kmh = p_speed, weight_kg = p_weight
  where id = p_player_id and positions is not null;
  if not found then
    raise exception 'no profile' using errcode = 'P0002';
  end if;
  perform private.save_measurement(p_player_id, p_speed, p_weight);
end;
$$;

revoke all on function private.save_measurement(uuid, numeric, numeric), private.log_measurement()
  from public;
revoke all on function public.record_measurement(uuid, numeric, numeric)
  from public, anon, authenticated;
grant execute on function public.record_measurement(uuid, numeric, numeric) to authenticated;

-- いま登録されている数字を、最初の記録にする
insert into public.player_measurements (player_id, measured_on, current_speed_kmh, weight_kg)
select id, (updated_at at time zone 'Asia/Tokyo')::date, current_speed_kmh, weight_kg
from public.players where current_speed_kmh is not null and weight_kg is not null;
