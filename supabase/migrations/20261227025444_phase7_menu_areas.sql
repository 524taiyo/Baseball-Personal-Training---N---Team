-- Phase 7-2: 練習メニューを分野で分ける。1つのメニューに複数の分野を付けられる。

create type public.menu_area as enum ('pitching', 'conditioning', 'batting', 'fielding');

alter table public.training_menus add column areas public.menu_area[];
-- これまでは投球の指導だけだったので、技術系はピッチングとして引き継ぐ
update public.training_menus set areas = array[
  case category when 'physical' then 'conditioning' else 'pitching' end
]::public.menu_area[];
alter table public.training_menus
  alter column areas set not null,
  add constraint menu_areas check (
    cardinality(areas) between 1 and 4 and array_position(areas, null) is null
  ),
  -- 技術系・身体系は選手の課題だけで使う。公開中の画面が読むため、列は残す
  alter column category drop not null;

grant insert (areas), update (areas) on public.training_menus to authenticated;

drop function public.save_menu(
  text, public.menu_category, text, text[], uuid[], uuid, integer, integer, uuid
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
  p_menu_id uuid default null
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_menu_id uuid;
  -- 重複を除き、決まった順に並べる
  v_areas public.menu_area[] := array(select distinct a from unnest(p_areas) as t (a) order by a);
begin
  if p_menu_id is null then
    insert into public.training_menus
      (name, areas, purpose, instructions, video_id, start_seconds, end_seconds)
    values
      (btrim(p_name), v_areas, btrim(p_purpose), p_instructions,
       p_video_id, p_start_seconds, p_end_seconds)
    returning id into v_menu_id;
  else
    update public.training_menus set
      name = btrim(p_name), areas = v_areas, purpose = btrim(p_purpose),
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

revoke all on function
  public.save_menu(text, public.menu_area[], text, text[], uuid[], uuid, integer, integer, uuid)
from public, anon, authenticated;
grant execute on function
  public.save_menu(text, public.menu_area[], text, text[], uuid[], uuid, integer, integer, uuid)
to authenticated;
