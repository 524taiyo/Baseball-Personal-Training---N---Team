import type { Enums } from "./database.types";
import { japanese, type Translate } from "./i18n/translate";

export type MenuArea = Enums<"menu_area">;

/** 画面に並べる順。DBの menu_area と同じ */
export const areaLabels: Record<MenuArea, string> = {
  pitching: "ピッチング",
  conditioning: "体づくり",
  batting: "バッティング",
  fielding: "守備",
};
export const AREAS = Object.keys(areaLabels) as MenuArea[];

export const AREAS_REQUIRED = "分野を1つ以上選んでください。";

export const areaNames = (areas: MenuArea[], t: Translate = japanese) =>
  areas.map((area) => t(areaLabels[area])).join(t.lang === "en" ? ", " : "・");

/** 分野ごとの件数。複数の分野を持つメニューは、それぞれに数える */
export function countAreas(menus: { areas: MenuArea[] }[]) {
  return AREAS.map((area) => ({
    area,
    count: menus.filter(({ areas }) => areas.includes(area)).length,
  })).filter(({ count }) => count > 0);
}

/** フォームで選んだ分野。1つもないか、知らない値があれば null */
export function parseAreas(form: FormData): MenuArea[] | null {
  const areas = form.getAll("areas").map(String);
  return areas.length > 0 && areas.every((area) => Object.hasOwn(areaLabels, area))
    ? (areas as MenuArea[])
    : null;
}

/**
 * 分野ごとに分ける。複数の分野を持つメニューは、最初の分野に1回だけ出す。
 * preferred に配信したコーチの分野を渡すと、選手が受けない分野の見出しを出さない
 */
export function groupByArea<T extends { menu: { areas: MenuArea[] } | null }>(
  items: T[],
  preferred: MenuArea[] = AREAS,
) {
  const areaOf = ({ menu }: T) => {
    const areas = AREAS.filter((area) => menu?.areas.includes(area));
    return areas.find((area) => preferred.includes(area)) ?? areas[0];
  };
  return AREAS.map((area) => ({
    area,
    items: items.filter((item) => areaOf(item) === area),
  })).filter((group) => group.items.length > 0);
}
