import { expect, test } from "vitest";
import { filterLibrary, NO_FILTER, type LibraryItem } from "./library-filter";

const item = (id: string, rest: Partial<LibraryItem>): LibraryItem => ({
  id,
  href: "/",
  name: id,
  areas: [],
  lines: [],
  words: [],
  mine: false,
  ...rest,
});
const items = [
  item("a", { name: "ステップ＆スロー", areas: ["pitching"], tagIds: ["t1"], mine: true }),
  item("b", { name: "ゴロ捕球", areas: ["fielding", "conditioning"], words: ["股関節"] }),
  item("c", { name: "Plank", areas: ["conditioning"], provider: "x", mine: true }),
];
const ids = (filter: Partial<typeof NO_FILTER>) =>
  filterLibrary(items, { ...NO_FILTER, ...filter }).map(({ id }) => id);

test("条件がなければ全部を、選ぶとすべての条件に合うものだけを返す", () => {
  expect(ids({})).toEqual(["a", "b", "c"]);
  expect(ids({ owner: "mine" })).toEqual(["a", "c"]);
  expect(ids({ owner: "others" })).toEqual(["b"]);
  expect(ids({ area: "conditioning" })).toEqual(["b", "c"]);
  expect(ids({ area: "conditioning", owner: "mine" })).toEqual(["c"]);
  expect(ids({ tagId: "t1" })).toEqual(["a"]);
  expect(ids({ provider: "x" })).toEqual(["c"]);
});

test("文字の種類の違いを無視し、名前以外の言葉でも探せる", () => {
  expect(ids({ text: "すてっぷ" })).toEqual(["a"]);
  expect(ids({ text: "ＰＬＡＮＫ" })).toEqual(["c"]);
  expect(ids({ text: "ごろ　股関節" })).toEqual(["b"]);
  expect(ids({ text: "ごろ plank" })).toEqual([]);
});
