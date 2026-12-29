-- Phase 7-2: コーチもタグを追加できる。名前を直せるのは自分が追加した分だけ
-- 削除は、ほかの人のメニューや課題からも外れるため、管理者だけのまま

-- 書き込みの権限を付けないため、いつもログイン中の本人になる。これまでの分は null
alter table public.tags
  add column created_by uuid default auth.uid() references public.profiles (id) on delete set null;

create policy "コーチが追加" on public.tags
  for insert to authenticated with check (
    (select private.has_role('coach')) and created_by = (select auth.uid())
  );
create policy "追加したコーチが編集" on public.tags
  for update to authenticated
  using ((select private.has_role('coach')) and created_by = (select auth.uid()))
  with check ((select private.has_role('coach')) and created_by = (select auth.uid()));
