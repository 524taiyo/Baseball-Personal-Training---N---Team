-- Phase 5: 同意・身体写真・評価・指導の終了

create extension if not exists pg_cron;

create type public.photo_angle as enum ('front', 'side', 'back');

alter table public.players add column ended_at timestamptz;

-- 非公開。サーバーで付加情報を消した JPEG だけを受け付ける
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 3145728, array['image/jpeg']);

create table public.photo_consents (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players (id) on delete cascade,
  -- 同意した説明文の版（src/lib/consent.ts）
  version smallint not null check (version > 0),
  agreed_by uuid references public.profiles (id) on delete set null,
  agreed_at timestamptz not null default now(),
  withdrawn_at timestamptz
);
create unique index photo_consents_active on public.photo_consents (player_id)
  where withdrawn_at is null;
create index on public.photo_consents (player_id);
create index on public.photo_consents (agreed_by);

-- 撮影日ごとの記録。写真を消しても評価は残す
create table public.photo_sessions (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players (id) on delete cascade,
  taken_on date not null,
  created_at timestamptz not null default now(),
  evaluation text check (char_length(btrim(evaluation)) between 1 and 1000),
  evaluated_at timestamptz,
  evaluated_by uuid references public.profiles (id) on delete set null,
  unique (player_id, taken_on),
  constraint evaluation_time check ((evaluation is null) = (evaluated_at is null))
);
create index on public.photo_sessions (evaluated_by);

create table public.body_photos (
  session_id uuid not null references public.photo_sessions (id) on delete cascade,
  angle public.photo_angle not null,
  -- 「選手ID/ランダムな値.jpg」
  storage_path text not null unique,
  created_at timestamptz not null default now(),
  primary key (session_id, angle)
);

-- ---------- 権限の判定 ----------

create function private.is_ended(p_player_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.players where id = p_player_id and ended_at is not null);
$$;

-- 写真は担当コーチと保護者だけ。管理者というだけでは見られない
create function private.can_view_photos(p_player_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.coaches_player(p_player_id) or private.guards_player(p_player_id);
$$;

create function private.can_add_photo(p_player_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.can_view_photos(p_player_id)
    and not private.is_ended(p_player_id)
    and exists (
      select 1 from public.photo_consents
      where player_id = p_player_id and withdrawn_at is null
    );
$$;

-- 決めた形の保存先でなければ null を返し、権限なしとして扱わせる
create function private.photo_player(p_path text) returns uuid
language sql immutable set search_path = '' as $$
  select case
    when p_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$' then split_part(p_path, '/', 1)::uuid
  end;
$$;

create function private.files_remain(p_player_id uuid, p_buckets text[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from storage.objects
    where bucket_id = any (p_buckets) and name like p_player_id::text || '/%'
  );
$$;

create or replace function private.can_submit(p_player_id uuid, p_menu_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.guards_player(p_player_id)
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

revoke all on function
  private.is_ended(uuid), private.can_view_photos(uuid), private.can_add_photo(uuid),
  private.photo_player(text), private.files_remain(uuid, text[])
from public;
grant execute on function
  private.is_ended(uuid), private.can_view_photos(uuid), private.can_add_photo(uuid),
  private.photo_player(text)
to authenticated, service_role;

-- ---------- テーブル・ファイルの権限 ----------

revoke all on public.photo_consents, public.photo_sessions, public.body_photos
  from anon, authenticated;
grant select on public.photo_consents, public.photo_sessions, public.body_photos to authenticated;
grant all on public.photo_consents, public.photo_sessions, public.body_photos to service_role;
alter table public.photo_consents enable row level security;
alter table public.photo_sessions enable row level security;
alter table public.body_photos enable row level security;

-- 書き込みは下の関数だけが行うため、閲覧のポリシーだけを作る
create policy "関係者が閲覧" on public.photo_consents
  for select to authenticated using (private.can_view_player(player_id));
create policy "担当コーチと保護者が閲覧" on public.photo_sessions
  for select to authenticated using (private.can_view_photos(player_id));
create policy "記録を見られる人が閲覧" on public.body_photos
  for select to authenticated using (
    exists (select 1 from public.photo_sessions s where s.id = session_id)
  );

create policy "身体写真: 担当コーチと保護者が閲覧" on storage.objects
  for select to authenticated using (
    bucket_id = 'photos' and private.can_view_photos(private.photo_player(name))
  );
create policy "身体写真: 同意があれば登録" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'photos' and private.can_add_photo(private.photo_player(name))
  );
create policy "身体写真: 担当コーチと保護者が削除" on storage.objects
  for delete to authenticated using (
    bucket_id = 'photos' and private.can_view_photos(private.photo_player(name))
  );
create policy "練習動画: 指導の終了後に担当コーチが削除" on storage.objects
  for delete to authenticated using (
    bucket_id = 'submissions'
    and private.coaches_player(private.submission_player(name))
    and private.is_ended(private.submission_player(name))
  );

alter policy "担当コーチが配信" on public.training_assignments with check (
  coach_id = (select auth.uid())
  and private.coaches_player(player_id)
  and not private.is_ended(player_id)
  and start_date >= private.today_in_tokyo()
);

-- ---------- 同意 ----------

create function public.give_photo_consent(p_player_id uuid, p_version integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.guards_player(p_player_id) or private.is_ended(p_player_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into public.photo_consents (player_id, version, agreed_by)
  values (p_player_id, p_version, auth.uid())
  on conflict (player_id) where withdrawn_at is null do nothing;
end;
$$;

-- 写真の記録を消す。評価のある撮影日は、評価だけを残す
create function private.clear_photos(p_player_id uuid) returns void
language sql set search_path = '' as $$
  delete from public.body_photos where session_id in (
    select id from public.photo_sessions where player_id = p_player_id
  );
  delete from public.photo_sessions where player_id = p_player_id and evaluation is null;
$$;
revoke all on function private.clear_photos(uuid) from public;

-- 写真ファイルは先にアプリが消す。1枚でも残っていれば取り消しを完了させない
create function public.withdraw_photo_consent(p_player_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.guards_player(p_player_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.photo_consents set withdrawn_at = now()
  where player_id = p_player_id and withdrawn_at is null;
  if private.files_remain(p_player_id, array['photos']) then
    raise exception 'files remain' using errcode = '55000';
  end if;
  perform private.clear_photos(p_player_id);
end;
$$;

-- ---------- 写真と評価 ----------

-- 送信済みの写真を記録する。同じ日の同じ向きがあれば置き換え、古い保存先を返す
create function public.save_photo(p_path text, p_taken_on date, p_angle public.photo_angle)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_player_id uuid := private.photo_player(p_path);
  v_session_id uuid;
  v_old_path text;
begin
  if not coalesce(private.can_add_photo(v_player_id), false) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  -- 同意の取り消しと同時に進まないようにする
  perform 1 from public.photo_consents
  where player_id = v_player_id and withdrawn_at is null for share;
  if not found then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_taken_on is null or p_taken_on > private.today_in_tokyo() or p_taken_on < '2000-01-01' then
    raise exception 'invalid date' using errcode = '22023';
  end if;
  if not exists (
    select 1 from storage.objects where bucket_id = 'photos' and name = p_path
  ) then
    raise exception 'file not found' using errcode = 'P0002';
  end if;

  insert into public.photo_sessions (player_id, taken_on) values (v_player_id, p_taken_on)
  on conflict (player_id, taken_on) do update set taken_on = excluded.taken_on
  returning id into v_session_id;
  select storage_path into v_old_path from public.body_photos
  where session_id = v_session_id and angle = p_angle;
  insert into public.body_photos (session_id, angle, storage_path)
  values (v_session_id, p_angle, p_path)
  on conflict (session_id, angle)
  do update set storage_path = excluded.storage_path, created_at = now();
  return v_old_path;
end;
$$;

-- 写真ファイルは先にアプリが消す
create function public.delete_session_photos(p_session_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_session public.photo_sessions;
begin
  select * into v_session from public.photo_sessions where id = p_session_id for update;
  if not found or not private.can_view_photos(v_session.player_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if exists (
    select 1 from public.body_photos p
    join storage.objects o on o.bucket_id = 'photos' and o.name = p.storage_path
    where p.session_id = p_session_id
  ) then
    raise exception 'files remain' using errcode = '55000';
  end if;
  delete from public.body_photos where session_id = p_session_id;
  if v_session.evaluation is null then
    delete from public.photo_sessions where id = p_session_id;
  end if;
end;
$$;

create function public.save_evaluation(p_session_id uuid, p_evaluation text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.photo_sessions set
    evaluation = btrim(p_evaluation), evaluated_at = now(), evaluated_by = auth.uid()
  where id = p_session_id and private.coaches_player(player_id);
  if not found then
    raise exception 'not allowed' using errcode = '42501';
  end if;
end;
$$;

-- ---------- 指導の終了 ----------

-- 先に終了の状態にして、新しい写真と動画を止める。ファイルはこの後にアプリが消す
create function public.end_coaching(p_player_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.coaches_player(p_player_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.players set ended_at = now() where id = p_player_id and ended_at is null;
  update public.photo_consents set withdrawn_at = now()
  where player_id = p_player_id and withdrawn_at is null;
  update public.training_assignments set canceled_at = now()
  where player_id = p_player_id and canceled_at is null
    and start_date > private.today_in_tokyo();
  update public.video_submissions set storage_path = null
  where player_id = p_player_id and storage_path is not null;
  perform private.clear_photos(p_player_id);
end;
$$;

create function public.player_files_remain(p_player_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.coaches_player(p_player_id)
    and private.files_remain(p_player_id, array['photos', 'submissions']);
$$;

-- 写真への同意は、保護者にもう一度もらう
create function public.resume_coaching(p_player_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.coaches_player(p_player_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if private.files_remain(p_player_id, array['photos', 'submissions']) then
    raise exception 'files remain' using errcode = '55000';
  end if;
  update public.players set ended_at = null where id = p_player_id;
end;
$$;

-- 終了から1年たった選手と、ほかに関わる選手のいない保護者のアカウントを消す。
-- 写真・動画のファイルが残っている選手は、消し残しに気付けるよう対象にしない
create function private.purge_ended_players() returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_players uuid[];
  v_guardians uuid[];
begin
  select array_agg(id) into v_players from public.players
  where ended_at < now() - interval '1 year'
    and not private.files_remain(id, array['photos', 'submissions']);
  if v_players is null then
    return;
  end if;
  select array_agg(distinct guardian_id) into v_guardians
  from public.guardian_players where player_id = any (v_players);
  delete from public.players where id = any (v_players);
  delete from auth.users u where u.id = any (v_guardians)
    and not exists (select 1 from public.guardian_players g where g.guardian_id = u.id)
    and not exists (
      select 1 from public.user_roles r where r.user_id = u.id and r.role <> 'guardian'
    );
end;
$$;
revoke all on function private.purge_ended_players() from public;

-- 毎日 3:30（日本時間）
select cron.schedule('purge-ended-players', '30 18 * * *', 'select private.purge_ended_players()');

revoke all on function
  public.give_photo_consent(uuid, integer), public.withdraw_photo_consent(uuid),
  public.save_photo(text, date, public.photo_angle), public.delete_session_photos(uuid),
  public.save_evaluation(uuid, text), public.end_coaching(uuid),
  public.player_files_remain(uuid), public.resume_coaching(uuid)
from public, anon, authenticated;
grant execute on function
  public.give_photo_consent(uuid, integer), public.withdraw_photo_consent(uuid),
  public.save_photo(text, date, public.photo_angle), public.delete_session_photos(uuid),
  public.save_evaluation(uuid, text), public.end_coaching(uuid),
  public.player_files_remain(uuid), public.resume_coaching(uuid)
to authenticated;
