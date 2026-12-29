import { expect, it } from "vitest";
import { canEditMenu, canEditVideo } from "./library";

const mine = { created_by: "me" };
const theirs = { created_by: "other" };
const old = { created_by: null };

it("コーチは自分が追加したメニューだけ、管理者は全部直せる", () => {
  expect([mine, theirs, old].map((menu) => canEditMenu("coach", "me", menu))).toEqual([
    true,
    false,
    false,
  ]);
  expect([mine, theirs, old].every((menu) => canEditMenu("admin", "me", menu))).toBe(true);
});

it("自分の動画でも、ほかの人のドリルで使っていれば直せない", () => {
  expect(canEditVideo("coach", "me", { ...mine, menus: [] })).toBe(true);
  expect(canEditVideo("coach", "me", { ...mine, menus: [mine] })).toBe(true);
  expect(canEditVideo("coach", "me", { ...mine, menus: [mine, theirs] })).toBe(false);
  expect(canEditVideo("coach", "me", { ...theirs, menus: [mine] })).toBe(false);
  expect(canEditVideo("admin", "me", { ...theirs, menus: [old] })).toBe(true);
});
