-- Phase 6-2: 音声入力の1日の上限。音声は保存しない

alter table private.ai_usage
  alter column count set default 0,
  add column voice_count integer not null default 0;

-- 使ってよければ1回分を数えて true、上限に達していれば false
create function public.use_voice_input() returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  -- 30秒の音声200回と検索200回を合わせても、Cloudflare の無料枠に収まる回数
  daily_limit constant integer := 200;
begin
  if not private.has_role('coach') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into private.ai_usage as usage (day, voice_count) values (private.today_in_tokyo(), 1)
  on conflict (day) do update set voice_count = usage.voice_count + 1
    where usage.voice_count < daily_limit;
  return found;
end;
$$;
revoke all on function public.use_voice_input() from public, anon, authenticated;
grant execute on function public.use_voice_input() to authenticated;
