-- Phase 7-2: 1人の選手を複数のコーチが担当する。配信はコーチごとに行う。

-- 期間の重複を禁止するのは、同じコーチの配信どうしだけ
alter table public.training_assignments
  drop constraint assignment_no_overlap,
  add constraint assignment_no_overlap exclude using gist (
    player_id with =,
    coach_id with =,
    daterange(start_date, end_date, '[]') with &&
  ) where (canceled_at is null);

-- 配信・返信・評価を変えられるのは書いた本人。本人が担当を外れたら、残りの担当が引き継ぐ
create function private.can_take_over(p_author_id uuid, p_player_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_author_id is null
    or p_author_id = (select auth.uid())
    or not exists (
      select 1 from public.coach_players
      where coach_id = p_author_id and player_id = p_player_id
    );
$$;
revoke all on function private.can_take_over(uuid, uuid) from public;
grant execute on function private.can_take_over(uuid, uuid) to authenticated, service_role;

alter policy "担当コーチが取り消し" on public.training_assignments
  using (
    canceled_at is null
    and private.coaches_player(player_id)
    and private.can_take_over(coach_id, player_id)
  );

create or replace function public.save_feedback(p_submission_id uuid, p_feedback text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.video_submissions set
    feedback = btrim(p_feedback),
    feedback_at = now(),
    feedback_by = auth.uid(),
    feedback_read_at = null
  where id = p_submission_id
    and private.coaches_player(player_id)
    and (feedback is null or private.can_take_over(feedback_by, player_id));
  if not found then
    raise exception 'not allowed' using errcode = '42501';
  end if;
end;
$$;

create or replace function public.save_evaluation(p_session_id uuid, p_evaluation text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.photo_sessions set
    evaluation = btrim(p_evaluation), evaluated_at = now(), evaluated_by = auth.uid()
  where id = p_session_id
    and private.coaches_player(player_id)
    and (evaluation is null or private.can_take_over(evaluated_by, player_id));
  if not found then
    raise exception 'not allowed' using errcode = '42501';
  end if;
end;
$$;

-- 同じ選手の担当コーチどうしも、互いの名前を見られる
create or replace function private.shares_player_with(p_user_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.guardian_players g
    join public.coach_players c on c.player_id = g.player_id
    where (g.guardian_id = p_user_id and c.coach_id = (select auth.uid()))
       or (c.coach_id = p_user_id and g.guardian_id = (select auth.uid()))
  ) or exists (
    select 1
    from public.coach_players mine
    join public.coach_players other on other.player_id = mine.player_id
    where mine.coach_id = (select auth.uid()) and other.coach_id = p_user_id
  );
$$;

-- 終了すると写真と動画が消えるため、ほかに担当がいる間は終了できない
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

-- ---------- 担当コーチの追加と解除（管理者だけ） ----------

create function public.add_player_coach(p_player_id uuid, p_coach_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role('admin') or not exists (
    select 1 from public.user_roles where user_id = p_coach_id and role = 'coach'
  ) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  perform 1 from public.players where id = p_player_id for update;
  insert into public.coach_players (coach_id, player_id) values (p_coach_id, p_player_id)
  on conflict do nothing;
end;
$$;

-- 担当が1人もいない選手を作らない。同時に外されても、選手の行のロックで1人は残る
create function public.remove_player_coach(p_player_id uuid, p_coach_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role('admin') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  perform 1 from public.players where id = p_player_id for update;
  if not exists (
    select 1 from public.coach_players where player_id = p_player_id and coach_id <> p_coach_id
  ) then
    raise exception 'last coach' using errcode = '55000';
  end if;
  delete from public.coach_players where player_id = p_player_id and coach_id = p_coach_id;
end;
$$;

revoke all on function
  public.add_player_coach(uuid, uuid), public.remove_player_coach(uuid, uuid)
from public, anon, authenticated;
grant execute on function
  public.add_player_coach(uuid, uuid), public.remove_player_coach(uuid, uuid)
to authenticated;
