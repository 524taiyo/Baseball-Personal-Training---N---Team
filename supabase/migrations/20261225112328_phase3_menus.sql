-- Phase 3: メニュー管理・タグ・YouTube。変更できるのは管理者だけ。

create type public.video_source as enum ('own', 'other');

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name = btrim(name) and char_length(name) between 1 and 30),
  created_at timestamptz not null default now()
);
create unique index tags_name_key on public.tags (lower(name));

-- 1本の動画を複数のメニューで使う。動画そのものは保存しない
create table public.videos (
  id uuid primary key default gen_random_uuid(),
  youtube_id text not null unique check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  title text not null check (char_length(btrim(title)) between 1 and 100),
  source public.video_source not null,
  terms_confirmed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint other_video_terms check (source = 'own' or terms_confirmed)
);
create trigger videos_touch before update on public.videos
  for each row execute function private.touch_updated_at();

alter table public.training_menus
  add column video_id uuid references public.videos (id),
  add column start_seconds integer,
  add column end_seconds integer,
  -- 配信の履歴を残すため削除せず、「使わない」日時を記録する
  add column archived_at timestamptz,
  add constraint menu_video_segment check (
    (video_id is null and start_seconds is null and end_seconds is null)
    or (video_id is not null and start_seconds is not null and end_seconds is not null
        and start_seconds >= 0 and end_seconds > start_seconds)
  ),
  add constraint menu_texts check (
    char_length(btrim(purpose)) between 1 and 500
    and cardinality(instructions) between 1 and 20
  );
create index on public.training_menus (video_id);

create table public.training_menu_tags (
  menu_id uuid not null references public.training_menus (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  primary key (menu_id, tag_id)
);
create index on public.training_menu_tags (tag_id);

create table public.player_issue_tags (
  issue_id uuid not null references public.player_issues (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  primary key (issue_id, tag_id)
);
create index on public.player_issue_tags (tag_id);

-- ---------- 権限 ----------

revoke all on public.tags, public.videos, public.training_menu_tags, public.player_issue_tags
  from anon, authenticated;
grant all on public.tags, public.videos, public.training_menu_tags, public.player_issue_tags
  to service_role;

grant select on public.tags, public.videos, public.training_menu_tags, public.player_issue_tags
  to authenticated;
grant insert (name), update (name), delete on public.tags to authenticated;
grant insert (youtube_id, title, source, terms_confirmed),
  update (youtube_id, title, source, terms_confirmed), delete on public.videos to authenticated;
grant insert (name, category, purpose, instructions, video_id, start_seconds, end_seconds),
  update (name, category, purpose, instructions, video_id, start_seconds, end_seconds, archived_at)
  on public.training_menus to authenticated;
grant insert, delete on public.training_menu_tags, public.player_issue_tags to authenticated;

alter table public.tags enable row level security;
alter table public.videos enable row level security;
alter table public.training_menu_tags enable row level security;
alter table public.player_issue_tags enable row level security;

create policy "管理者とコーチが閲覧" on public.tags
  for select to authenticated using (
    (select private.has_role('admin')) or (select private.has_role('coach'))
  );
create policy "管理者が追加" on public.tags
  for insert to authenticated with check ((select private.has_role('admin')));
create policy "管理者が編集" on public.tags
  for update to authenticated
  using ((select private.has_role('admin'))) with check ((select private.has_role('admin')));
create policy "管理者が削除" on public.tags
  for delete to authenticated using ((select private.has_role('admin')));

-- メニューを見られる人は、その動画も見られる
create policy "管理者・コーチ・配信された保護者が閲覧" on public.videos
  for select to authenticated using (
    (select private.has_role('admin'))
    or (select private.has_role('coach'))
    or exists (select 1 from public.training_menus m where m.video_id = videos.id)
  );
create policy "管理者が追加" on public.videos
  for insert to authenticated with check ((select private.has_role('admin')));
create policy "管理者が編集" on public.videos
  for update to authenticated
  using ((select private.has_role('admin'))) with check ((select private.has_role('admin')));
create policy "管理者が削除" on public.videos
  for delete to authenticated using ((select private.has_role('admin')));

create policy "管理者が追加" on public.training_menus
  for insert to authenticated with check ((select private.has_role('admin')));
create policy "管理者が編集" on public.training_menus
  for update to authenticated
  using ((select private.has_role('admin'))) with check ((select private.has_role('admin')));

create policy "管理者とコーチが閲覧" on public.training_menu_tags
  for select to authenticated using (
    (select private.has_role('admin')) or (select private.has_role('coach'))
  );
create policy "管理者が追加" on public.training_menu_tags
  for insert to authenticated with check ((select private.has_role('admin')));
create policy "管理者が削除" on public.training_menu_tags
  for delete to authenticated using ((select private.has_role('admin')));

-- 選手に関わる情報なので、見える範囲は課題と同じにそろえる
create policy "課題を見られる人が閲覧" on public.player_issue_tags
  for select to authenticated using (
    exists (select 1 from public.player_issues i where i.id = issue_id)
  );
create policy "担当コーチが追加" on public.player_issue_tags
  for insert to authenticated with check (
    exists (
      select 1 from public.player_issues i
      where i.id = issue_id and private.coaches_player(i.player_id)
    )
  );
create policy "担当コーチが削除" on public.player_issue_tags
  for delete to authenticated using (
    exists (
      select 1 from public.player_issues i
      where i.id = issue_id and private.coaches_player(i.player_id)
    )
  );

-- 「使わない」メニューは新しく配信できない
-- security definer: training_menus の閲覧ポリシーがこの表を参照しているため、循環を避ける
create function private.menu_is_active(p_menu_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.training_menus where id = p_menu_id and archived_at is null
  );
$$;
revoke all on function private.menu_is_active(uuid) from public;
grant execute on function private.menu_is_active(uuid) to authenticated, service_role;

alter policy "配信したコーチが追加" on public.training_assignment_items with check (
  exists (
    select 1 from public.training_assignments a
    where a.id = assignment_id
      and a.coach_id = (select auth.uid())
      and a.canceled_at is null
      and private.coaches_player(a.player_id)
  )
  and private.menu_is_active(menu_id)
);

-- ---------- 本体とタグをまとめて保存する処理（可否は上のRLSで判定） ----------

create function public.save_menu(
  p_name text,
  p_category public.menu_category,
  p_purpose text,
  p_instructions text[],
  p_tag_ids uuid[],
  p_video_id uuid default null,
  p_start_seconds integer default null,
  p_end_seconds integer default null,
  p_menu_id uuid default null
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_menu_id uuid;
begin
  if p_menu_id is null then
    insert into public.training_menus
      (name, category, purpose, instructions, video_id, start_seconds, end_seconds)
    values
      (btrim(p_name), p_category, btrim(p_purpose), p_instructions,
       p_video_id, p_start_seconds, p_end_seconds)
    returning id into v_menu_id;
  else
    update public.training_menus set
      name = btrim(p_name), category = p_category, purpose = btrim(p_purpose),
      instructions = p_instructions, video_id = p_video_id,
      start_seconds = p_start_seconds, end_seconds = p_end_seconds
    where id = p_menu_id
    returning id into v_menu_id;
    if v_menu_id is null then
      raise exception 'not allowed' using errcode = '42501';
    end if;
    delete from public.training_menu_tags where menu_id = v_menu_id;
  end if;
  insert into public.training_menu_tags (menu_id, tag_id)
  select distinct v_menu_id, tag_id from unnest(p_tag_ids) as t (tag_id);
  return v_menu_id;
end;
$$;

create function public.save_issue(
  p_player_id uuid,
  p_category public.menu_category,
  p_description text,
  p_tag_ids uuid[],
  p_issue_id uuid default null
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_issue_id uuid;
begin
  if p_issue_id is null then
    insert into public.player_issues (player_id, category, description)
    values (p_player_id, p_category, btrim(p_description))
    returning id into v_issue_id;
  else
    update public.player_issues set category = p_category, description = btrim(p_description)
    where id = p_issue_id and player_id = p_player_id
    returning id into v_issue_id;
    if v_issue_id is null then
      raise exception 'not allowed' using errcode = '42501';
    end if;
    delete from public.player_issue_tags where issue_id = v_issue_id;
  end if;
  insert into public.player_issue_tags (issue_id, tag_id)
  select distinct v_issue_id, tag_id from unnest(p_tag_ids) as t (tag_id);
  return v_issue_id;
end;
$$;

revoke all on function
  public.save_menu(text, public.menu_category, text, text[], uuid[], uuid, integer, integer, uuid),
  public.save_issue(uuid, public.menu_category, text, uuid[], uuid)
from public, anon, authenticated;
grant execute on function
  public.save_menu(text, public.menu_category, text, text[], uuid[], uuid, integer, integer, uuid),
  public.save_issue(uuid, public.menu_category, text, uuid[], uuid)
to authenticated;

-- ---------- 見本のタグ（検索を試すため。管理画面で変更・削除できる） ----------

insert into public.tags (name) values
  ('体の開き'), ('軸足'), ('体重移動'), ('腕の振り'), ('フィニッシュ'),
  ('股関節'), ('胸まわり'), ('バランス'), ('下半身の力');

insert into public.training_menu_tags (menu_id, tag_id)
select m.id, t.id
from (values
  ('片足バランスからのシャドーピッチング', array['軸足', 'バランス']),
  ('壁を使ったヒップファースト', array['体重移動', '股関節']),
  ('ステップ・アンド・ツイスト', array['体の開き', '体重移動']),
  ('片ひざ立ちスロー', array['腕の振り', '胸まわり']),
  ('フィニッシュ姿勢キープ', array['フィニッシュ', 'バランス']),
  ('ヒップヒンジ', array['股関節', '下半身の力']),
  ('片足立ちバランス', array['軸足', 'バランス']),
  ('四つんばいの胸ひねり', array['胸まわり', '体の開き']),
  ('フロントランジ', array['下半身の力', 'フィニッシュ']),
  ('股関節のストレッチ', array['股関節'])
) as sample (menu, tags)
join public.training_menus m on m.name = sample.menu
join public.tags t on t.name = any (sample.tags);
