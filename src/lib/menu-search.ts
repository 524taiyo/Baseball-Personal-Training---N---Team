import type { MenuArea } from "./menu-areas";

type Searchable = { id: string; areas: MenuArea[]; tags: { tag_id: string }[] };
export type MenuFilter = { area: MenuArea | null; tagIds: string[] };

/**
 * 開いている分野のうち、選んだタグのどれか1つでも付いたメニューを、一致の多い順に返す。
 * 選択済みのメニューは、タグに合わなくても一覧に残す。
 */
export function searchMenus<T extends Searchable>(
  menus: T[],
  filter: MenuFilter,
  selectedIds: string[],
): T[] {
  const matches = (menu: T) => menu.tags.filter((tag) => filter.tagIds.includes(tag.tag_id)).length;
  return menus
    .filter(
      (menu) =>
        (!filter.area || menu.areas.includes(filter.area)) &&
        (filter.tagIds.length === 0 || matches(menu) > 0 || selectedIds.includes(menu.id)),
    )
    .sort((a, b) => matches(b) - matches(a));
}
