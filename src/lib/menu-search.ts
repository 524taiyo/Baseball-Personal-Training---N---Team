import type { Enums } from "./database.types";

type Searchable = { id: string; category: Enums<"menu_category">; tags: { tag_id: string }[] };
export type MenuFilter = { category: Enums<"menu_category"> | null; tagIds: string[] };

/**
 * 選んだタグのどれか1つでも付いたメニューを、一致の多い順に返す。
 * 選択済みのメニューは、条件に合わなくても一覧に残す。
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
        selectedIds.includes(menu.id) ||
        ((!filter.category || menu.category === filter.category) &&
          (filter.tagIds.length === 0 || matches(menu) > 0)),
    )
    .sort((a, b) => matches(b) - matches(a));
}
