-- Phase 7-2: コーチも動画とメニューを追加できる。直せるのは自分が追加した分だけ（管理者は全部）

-- 書き込みの権限を付けないため、いつもログイン中の本人になる。これまでの分は null（管理者だけが直せる）
alter table public.training_menus
  add column created_by uuid default auth.uid() references public.profiles (id) on delete set null;
alter table public.videos
  add column created_by uuid default auth.uid() references public.profiles (id) on delete set null;

-- 自分が追加した動画でも、ほかの人のドリルで使っていれば直せない（ほかの人のメニューまで変わるため）
-- security definer: training_menus の閲覧ポリシーとの循環を避ける
create function private.others_use_video(p_video_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.training_menus
    where video_id = p_video_id and created_by is distinct from (select auth.uid())
  );
$$;
revoke all on function private.others_use_video(uuid) from public;
grant execute on function private.others_use_video(uuid) to authenticated, service_role;

create policy "コーチが追加" on public.training_menus
  for insert to authenticated with check (
    (select private.has_role('coach')) and created_by = (select auth.uid())
  );
create policy "追加したコーチが編集" on public.training_menus
  for update to authenticated
  using ((select private.has_role('coach')) and created_by = (select auth.uid()))
  with check ((select private.has_role('coach')) and created_by = (select auth.uid()));

create policy "メニューを追加したコーチが追加" on public.training_menu_tags
  for insert to authenticated with check (
    (select private.has_role('coach')) and exists (
      select 1 from public.training_menus m
      where m.id = menu_id and m.created_by = (select auth.uid())
    )
  );
create policy "メニューを追加したコーチが削除" on public.training_menu_tags
  for delete to authenticated using (
    (select private.has_role('coach')) and exists (
      select 1 from public.training_menus m
      where m.id = menu_id and m.created_by = (select auth.uid())
    )
  );

create policy "コーチが追加" on public.videos
  for insert to authenticated with check (
    (select private.has_role('coach')) and created_by = (select auth.uid())
  );
create policy "追加したコーチが編集" on public.videos
  for update to authenticated
  using (
    (select private.has_role('coach'))
    and created_by = (select auth.uid())
    and not private.others_use_video(id)
  )
  with check ((select private.has_role('coach')) and created_by = (select auth.uid()));
create policy "追加したコーチが削除" on public.videos
  for delete to authenticated using (
    (select private.has_role('coach')) and created_by = (select auth.uid())
  );
