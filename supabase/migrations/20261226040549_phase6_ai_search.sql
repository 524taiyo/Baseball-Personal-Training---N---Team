-- Phase 6-1: AI検索の1日の上限。入力した文章は保存しない

create table private.ai_usage (
  day date primary key,
  count integer not null
);

-- 使ってよければ1回分を数えて true、上限に達していれば false
create function public.use_ai_search() returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  -- Cloudflare の無料枠（1日10,000 Neurons）に収まる回数
  daily_limit constant integer := 200;
begin
  if not private.has_role('coach') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into private.ai_usage as usage (day, count) values (private.today_in_tokyo(), 1)
  on conflict (day) do update set count = usage.count + 1 where usage.count < daily_limit;
  return found;
end;
$$;
revoke all on function public.use_ai_search() from public, anon, authenticated;
grant execute on function public.use_ai_search() to authenticated;
