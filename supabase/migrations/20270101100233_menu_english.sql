-- メニューの英語。英語を選んだ保護者・選手に出す。3つそろっているか、1つもないか
alter table public.training_menus
  add column name_en text check (char_length(btrim(name_en)) between 1 and 150),
  add column purpose_en text check (char_length(btrim(purpose_en)) between 1 and 1500),
  add column instructions_en text[] check (cardinality(instructions_en) between 1 and 20),
  add constraint training_menus_english_complete
    check (num_nonnulls(name_en, purpose_en, instructions_en) in (0, 3));

grant insert (name_en, purpose_en, instructions_en), update (name_en, purpose_en, instructions_en)
  on public.training_menus to authenticated;

drop function public.save_menu(
  text, public.menu_area[], text, text[], uuid[], uuid, integer, integer, uuid
);
create function public.save_menu(
  p_name text,
  p_areas public.menu_area[],
  p_purpose text,
  p_instructions text[],
  p_tag_ids uuid[],
  p_video_id uuid default null,
  p_start_seconds integer default null,
  p_end_seconds integer default null,
  p_menu_id uuid default null,
  p_name_en text default null,
  p_purpose_en text default null,
  p_instructions_en text[] default null
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_menu_id uuid;
  -- 重複を除き、決まった順に並べる
  v_areas public.menu_area[] := array(select distinct a from unnest(p_areas) as t (a) order by a);
begin
  if p_menu_id is null then
    insert into public.training_menus
      (name, areas, purpose, instructions, video_id, start_seconds, end_seconds,
       name_en, purpose_en, instructions_en)
    values
      (btrim(p_name), v_areas, btrim(p_purpose), p_instructions,
       p_video_id, p_start_seconds, p_end_seconds,
       btrim(p_name_en), btrim(p_purpose_en), p_instructions_en)
    returning id into v_menu_id;
  else
    update public.training_menus set
      name = btrim(p_name), areas = v_areas, purpose = btrim(p_purpose),
      instructions = p_instructions, video_id = p_video_id,
      start_seconds = p_start_seconds, end_seconds = p_end_seconds,
      name_en = btrim(p_name_en), purpose_en = btrim(p_purpose_en),
      instructions_en = p_instructions_en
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

revoke all on function public.save_menu(
  text, public.menu_area[], text, text[], uuid[], uuid, integer, integer, uuid, text, text, text[]
) from public, anon, authenticated;
grant execute on function public.save_menu(
  text, public.menu_area[], text, text[], uuid[], uuid, integer, integer, uuid, text, text, text[]
) to authenticated;

-- AIで英語の下書きを作る回数の、1日の上限。文章は保存しない
alter table private.ai_usage add column translation_count integer not null default 0;

create function public.use_menu_translation() returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  -- 検索と音声の分を残して、Cloudflare の無料枠に収まる見込みの回数
  daily_limit constant integer := 50;
begin
  if not (private.has_role('coach') or private.has_role('admin')) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into private.ai_usage as usage (day, translation_count)
  values (private.today_in_tokyo(), 1)
  on conflict (day) do update set translation_count = usage.translation_count + 1
    where usage.translation_count < daily_limit;
  return found;
end;
$$;
revoke all on function public.use_menu_translation() from public, anon, authenticated;
grant execute on function public.use_menu_translation() to authenticated;
