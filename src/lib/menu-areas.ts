import type { Enums } from "./database.types";

export type MenuArea = Enums<"menu_area">;

/** 画面に並べる順。DBの menu_area と同じ */
export const areaLabels: Record<MenuArea, string> = {
  pitching: "ピッチング",
  conditioning: "体づくり",
  batting: "バッティング",
  fielding: "守備",
};
export const AREAS = Object.keys(areaLabels) as MenuArea[];

export const areaNames = (areas: MenuArea[]) => areas.map((area) => areaLabels[area]).join("・");

/** 分野ごとの件数。複数の分野を持つメニューは、それぞれに数える */
export function countAreas(menus: { areas: MenuArea[] }[]) {
  return AREAS.map((area) => ({
    area,
    count: menus.filter(({ areas }) => areas.includes(area)).length,
  })).filter(({ count }) => count > 0);
}

/** 分野ごとに分ける。複数の分野を持つメニューは、最初の分野に1回だけ出す */
export function groupByArea<T extends { menu: { areas: MenuArea[] } | null }>(items: T[]) {
  return AREAS.map((area) => ({
    area,
    items: items.filter(({ menu }) => AREAS.find((one) => menu?.areas.includes(one)) === area),
  })).filter((group) => group.items.length > 0);
}
