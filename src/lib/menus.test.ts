import { describe, expect, it } from "vitest";
import { areaNames, countAreas, groupByArea, type MenuArea } from "./menu-areas";
import { parseMenu, parseVideo } from "./menu-form";
import { searchMenus } from "./menu-search";
import { embedUrl, formatTime, parseTime, parseYouTubeId } from "./video";

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.append(key, value));
  return data;
}
const ID = "abcDEF_-123";

describe("YouTubeのURL", () => {
  it.each([
    `https://www.youtube.com/watch?v=${ID}&t=30s`,
    `https://youtu.be/${ID}?si=xyz`,
    `https://m.youtube.com/watch?app=desktop&v=${ID}`,
    `https://youtube.com/shorts/${ID}`,
    `https://www.youtube.com/live/${ID}`,
    ` youtu.be/${ID} `,
  ])("%s から動画IDを取り出す", (url) => {
    expect(parseYouTubeId(url)).toBe(ID);
  });
  it.each([
    "",
    "動画",
    `https://example.com/watch?v=${ID}`,
    `https://youtube.com.example.com/watch?v=${ID}`,
    "https://www.youtube.com/watch?v=short",
    "https://www.youtube.com/playlist?list=PL123",
    "https://www.youtube.com/@channel",
  ])("%s は受け付けない", (url) => {
    expect(parseYouTubeId(url)).toBeNull();
  });
  it("指定した区間の再生URLを作る", () => {
    const url = new URL(embedUrl({ youtubeId: ID, start: 15, end: 40 }));
    expect(url.pathname).toBe(`/embed/${ID}`);
    expect([url.searchParams.get("start"), url.searchParams.get("end")]).toEqual(["15", "40"]);
  });
});

describe("時間", () => {
  it.each([
    ["0:15", 15],
    ["1:05", 65],
    ["65", 65],
    ["１：０５", 65],
    ["1:02:03", 3723],
  ])("%s を秒にする", (text, seconds) => expect(parseTime(text)).toBe(seconds));
  it.each(["", "abc", "1:70", "-5", "1.5", "1:2:3:4"])("%s は受け付けない", (text) => {
    expect(parseTime(text)).toBeNull();
  });
  it("表示用に戻す", () => {
    expect([5, 65, 3723].map(formatTime)).toEqual(["0:05", "1:05", "1:02:03"]);
  });
});

const menu = {
  name: "ドリル",
  areas: "pitching",
  purpose: "目的",
  instructions: " 立つ \n\n投げる\n",
  video_id: "",
  start: "",
  end: "",
};

describe("メニューの入力", () => {
  it("分野は1つ以上必要で、複数選べる", () => {
    expect(parseMenu(form({ ...menu, areas: "running" })).errors).toHaveProperty("areas");
    const none = form(menu);
    none.delete("areas");
    expect(parseMenu(none).errors).toHaveProperty("areas");
    const both = form(menu);
    both.append("areas", "batting");
    expect(parseMenu(both)).toMatchObject({ values: { areas: ["pitching", "batting"] } });
  });
  it("動画なしで登録でき、やり方は空行を除いて1行ずつに分ける", () => {
    expect(parseMenu(form(menu))).toMatchObject({
      values: { instructions: ["立つ", "投げる"], video: null },
    });
  });
  it("動画を選んだら、正しい順の時間が必要", () => {
    const video = { ...menu, video_id: "v" };
    expect(Object.keys(parseMenu(form(video)).errors!)).toEqual(["start", "end"]);
    expect(parseMenu(form({ ...video, start: "0:40", end: "0:40" })).errors).toHaveProperty("end");
    expect(parseMenu(form({ ...video, start: "0:15", end: "0:40" }))).toMatchObject({
      values: { video: { id: "v", start: 15, end: 40 } },
    });
  });
});

describe("動画の入力", () => {
  const video = { url: `https://youtu.be/${ID}`, title: "基礎", source: "other" };
  it("他の人の動画は、利用条件の確認が必要", () => {
    expect(parseVideo(form(video)).errors).toHaveProperty("terms");
    expect(parseVideo(form({ ...video, terms: "on" })).errors).toBeUndefined();
    expect(parseVideo(form({ ...video, source: "own" })).errors).toBeUndefined();
  });
});

describe("タグ検索", () => {
  const item = (id: string, areas: MenuArea[], ...tags: string[]) => ({
    id,
    areas,
    tags: tags.map((tag_id) => ({ tag_id })),
  });
  const menus = [
    item("a", ["pitching"], "開き"),
    item("b", ["conditioning"], "股関節"),
    item("c", ["pitching", "batting"], "開き", "股関節"),
    item("d", ["conditioning"]),
  ];
  const ids = (...args: Parameters<typeof searchMenus>) => searchMenus(...args).map(({ id }) => id);

  it("どれか1つでも一致すれば、一致の多い順に出す", () => {
    expect(ids(menus, { area: null, tagIds: ["開き", "股関節"] }, [])).toEqual(["c", "a", "b"]);
  });
  it("分野とタグを組み合わせる。条件がなければすべて出す", () => {
    expect(ids(menus, { area: "conditioning", tagIds: ["股関節"] }, [])).toEqual(["b"]);
    expect(ids(menus, { area: null, tagIds: [] }, [])).toEqual(["a", "b", "c", "d"]);
  });
  it("選択済みのメニューは、タグに合わなくても、その分野の中に残る", () => {
    expect(ids(menus, { area: null, tagIds: ["開き"] }, ["d"])).toEqual(["a", "c", "d"]);
    expect(ids(menus, { area: "pitching", tagIds: ["開き"] }, ["d"])).toEqual(["a", "c"]);
  });
  it("複数の分野を持つメニューは、どの分野でも見つかり、件数はそれぞれに数える", () => {
    expect(ids(menus, { area: "batting", tagIds: [] }, [])).toEqual(["c"]);
    expect(countAreas(menus)).toEqual([
      { area: "pitching", count: 2 },
      { area: "conditioning", count: 2 },
      { area: "batting", count: 1 },
    ]);
    expect(areaNames(menus[2]!.areas)).toBe("ピッチング・バッティング");
  });
  it("分野ごとに分けるとき、同じメニューは1回だけ出す", () => {
    const groups = groupByArea(menus.map((menu) => ({ menu })));
    expect(groups.map(({ area, items }) => [area, ...items.map(({ menu }) => menu.id)])).toEqual([
      ["pitching", "a", "c"],
      ["conditioning", "b", "d"],
    ]);
  });
  it("打撃だけのコーチが配信したら、投球の見出しを出さない", () => {
    const groups = groupByArea([{ menu: menus[2]! }], ["batting"]);
    expect(groups.map(({ area }) => area)).toEqual(["batting"]);
    // 後から担当の分野が変わっても、配信済みのメニューは消えない
    expect(groupByArea([{ menu: menus[1]! }], ["batting"])).toHaveLength(1);
  });
});
