-- 保護者・選手が選んだ言語。画面と、届く通知の文に使う
alter table public.profiles
  add column language text not null default 'ja' check (language in ('ja', 'en'));

create function public.set_language(p_language text) returns void
language sql security definer set search_path = '' as $$
  update public.profiles set language = p_language where id = (select auth.uid());
$$;
revoke all on function public.set_language(text) from public, anon;
grant execute on function public.set_language(text) to authenticated;
