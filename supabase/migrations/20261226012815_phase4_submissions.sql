-- Phase 4: 練習動画の提出とフィードバック

-- 非公開。大きさと形式はここで強制する
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('submissions', 'submissions', false, 52428800,
  array['video/mp4', 'video/quicktime', 'video/webm', 'video/3gpp', 'video/x-m4v']);

create table public.video_submissions (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players (id) on delete cascade,
  menu_id uuid not null references public.training_menus (id),
  -- 「選手ID/メニューID/ランダムな値.拡張子」。動画を消したら null（コメントと提出日は残す）
  storage_path text unique,
  submitted_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  feedback text check (char_length(btrim(feedback)) between 1 and 1000),
  feedback_at timestamptz,
  feedback_by uuid references public.profiles (id) on delete set null,
  feedback_read_at timestamptz,
  constraint feedback_time check ((feedback is null) = (feedback_at is null))
);
create index on public.video_submissions (player_id, menu_id, created_at desc);
create index on public.video_submissions (menu_id);
create index on public.video_submissions (submitted_by);
create index on public.video_submissions (feedback_by);

revoke all on public.video_submissions from anon, authenticated;
grant select on public.video_submissions to authenticated;
grant all on public.video_submissions to service_role;
alter table public.video_submissions enable row level security;

-- 書き込みは下の関数だけが行うため、閲覧のポリシーだけを作る
create policy "関係者が閲覧" on public.video_submissions
  for select to authenticated using (private.can_view_player(player_id));

-- 配信を取り消しても、提出した動画のメニュー名は見られるようにする
alter policy "管理者・コーチ・配信された保護者が閲覧" on public.training_menus using (
  (select private.has_role('admin'))
  or (select private.has_role('coach'))
  or exists (select 1 from public.training_assignment_items i where i.menu_id = training_menus.id)
  or exists (select 1 from public.video_submissions s where s.menu_id = training_menus.id)
);

-- ---------- 動画ファイルの権限 ----------

-- 決めた形の保存先でなければ null を返し、権限なしとして扱わせる
create function private.submission_player(p_path text) returns uuid
language sql immutable set search_path = '' as $$
  select case
    when p_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}\.(mp4|mov|webm|3gp|m4v)$'
    then split_part(p_path, '/', 1)::uuid
  end;
$$;

-- いま配信中のメニューにだけ提出できる
create function private.can_submit(p_player_id uuid, p_menu_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.guards_player(p_player_id) and exists (
    select 1
    from public.training_assignments a
    join public.training_assignment_items i on i.assignment_id = a.id
    where a.player_id = p_player_id
      and i.menu_id = p_menu_id
      and a.canceled_at is null
      and private.today_in_tokyo() between a.start_date and a.end_date
  );
$$;

revoke all on function private.submission_player(text), private.can_submit(uuid, uuid) from public;
grant execute on function private.submission_player(text), private.can_submit(uuid, uuid)
  to authenticated, service_role;

create policy "練習動画: 関係者が閲覧" on storage.objects
  for select to authenticated using (
    bucket_id = 'submissions' and private.can_view_player(private.submission_player(name))
  );
create policy "練習動画: 保護者が提出" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'submissions'
    and private.submission_player(name) is not null
    and private.can_submit(private.submission_player(name), split_part(name, '/', 2)::uuid)
  );
create policy "練習動画: 保護者が削除" on storage.objects
  for delete to authenticated using (
    bucket_id = 'submissions' and private.guards_player(private.submission_player(name))
  );

-- ---------- 提出・返信 ----------

-- 送信済みの動画を提出として記録し、最新と前回より古い動画への参照を外す
create function public.submit_video(p_path text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_player_id uuid := private.submission_player(p_path);
  v_menu_id uuid;
  v_id uuid;
begin
  if v_player_id is null then
    raise exception 'invalid path' using errcode = '22023';
  end if;
  v_menu_id := split_part(p_path, '/', 2)::uuid;
  if not private.can_submit(v_player_id, v_menu_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if not exists (
    select 1 from storage.objects where bucket_id = 'submissions' and name = p_path
  ) then
    raise exception 'file not found' using errcode = 'P0002';
  end if;

  -- 同時に提出されても「最新と前回」を正しく数える
  perform pg_advisory_xact_lock(hashtextextended(v_player_id::text || v_menu_id::text, 0));
  insert into public.video_submissions (player_id, menu_id, storage_path, submitted_by, created_at)
  values (v_player_id, v_menu_id, p_path, auth.uid(), clock_timestamp())
  returning id into v_id;

  update public.video_submissions set storage_path = null
  where id in (
    select id from public.video_submissions
    where player_id = v_player_id and menu_id = v_menu_id and storage_path is not null
    order by created_at desc
    offset 2
  );
  return v_id;
end;
$$;

-- 保護者が動画を消す。返信があれば返信と提出日は残す
create function public.delete_submission(p_submission_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_submission public.video_submissions;
begin
  select * into v_submission from public.video_submissions where id = p_submission_id for update;
  if not found or not private.guards_player(v_submission.player_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if v_submission.feedback is null then
    delete from public.video_submissions where id = p_submission_id;
  else
    update public.video_submissions set storage_path = null where id = p_submission_id;
  end if;
end;
$$;

create function public.save_feedback(p_submission_id uuid, p_feedback text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.video_submissions set
    feedback = btrim(p_feedback),
    feedback_at = now(),
    feedback_by = auth.uid(),
    feedback_read_at = null
  where id = p_submission_id and private.coaches_player(player_id);
  if not found then
    raise exception 'not allowed' using errcode = '42501';
  end if;
end;
$$;

create function public.mark_feedback_read(p_submission_ids uuid[]) returns void
language sql security definer set search_path = '' as $$
  update public.video_submissions set feedback_read_at = now()
  where id = any (p_submission_ids)
    and feedback is not null
    and feedback_read_at is null
    and private.guards_player(player_id);
$$;

revoke all on function
  public.submit_video(text), public.delete_submission(uuid),
  public.save_feedback(uuid, text), public.mark_feedback_read(uuid[])
from public, anon, authenticated;
grant execute on function
  public.submit_video(text), public.delete_submission(uuid),
  public.save_feedback(uuid, text), public.mark_feedback_read(uuid[])
to authenticated;
