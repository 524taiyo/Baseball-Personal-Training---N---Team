-- 身体写真の機能をやめる（2027-01-01 発注者の決定）。写真・同意・評価の記録は1件もない
do $$
begin
  if exists (select 1 from storage.objects where bucket_id = 'photos')
    or exists (select 1 from public.body_photos) then
    raise exception 'photos remain';
  end if;
end;
$$;

-- ---------- 写真と共有していた関数から、写真を外す ----------

create or replace function public.end_coaching(p_player_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.coaches_player(p_player_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  perform 1 from public.players where id = p_player_id for update;
  if (select count(*) from public.coach_players where player_id = p_player_id) > 1 then
    raise exception 'other coaches remain' using errcode = '55000';
  end if;
  update public.players set ended_at = now() where id = p_player_id and ended_at is null;
  update public.training_assignments set canceled_at = now()
  where player_id = p_player_id and canceled_at is null
    and start_date > private.today_in_tokyo();
  update public.video_submissions set storage_path = null
  where player_id = p_player_id and storage_path is not null;
end;
$$;

create or replace function public.player_files_remain(p_player_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.coaches_player(p_player_id)
    and private.files_remain(p_player_id, array['submissions']);
$$;

create or replace function public.resume_coaching(p_player_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.coaches_player(p_player_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if private.files_remain(p_player_id, array['submissions']) then
    raise exception 'files remain' using errcode = '55000';
  end if;
  update public.players set ended_at = null where id = p_player_id;
end;
$$;

create or replace function private.purge_ended_players() returns void
language sql security definer set search_path = '' as $$
  -- 動画のファイルが残っている選手は、消し残しに気付けるよう対象にしない
  select private.remove_players(array(
    select id from public.players
    where ended_at < now() - interval '1 year'
      and not private.files_remain(id, array['submissions'])
  ));
$$;

create or replace function public.delete_player(p_player_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role('admin') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if not private.is_ended(p_player_id) then
    raise exception 'not stopped' using errcode = '55000';
  end if;
  if private.files_remain(p_player_id, array['submissions']) then
    raise exception 'files remain' using errcode = '55000';
  end if;
  perform private.remove_players(array[p_player_id]);
end;
$$;

-- ---------- 写真だけのものを消す ----------

drop policy "身体写真: 担当コーチと保護者が閲覧" on storage.objects;
drop policy "身体写真: 同意があれば登録" on storage.objects;
drop policy "身体写真: 担当コーチと保護者が削除" on storage.objects;
drop function
  public.give_photo_consent(uuid, integer), public.withdraw_photo_consent(uuid),
  public.save_photo(text, date, public.photo_angle), public.delete_session_photos(uuid),
  public.save_evaluation(uuid, text), private.clear_photos(uuid);
drop table public.body_photos, public.photo_sessions, public.photo_consents;
drop function
  private.can_add_photo(uuid), private.can_view_photos(uuid), private.photo_player(text);
drop type public.photo_angle;

-- 空の保存場所を消す。SQLからの削除は、この設定をしたときだけ通る
select set_config('storage.allow_delete_query', 'true', true);
delete from storage.buckets where id = 'photos';
