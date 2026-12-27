import { expect, test } from "vitest";
import { canTakeOver } from "./coaches";

const coaches = [{ profile: { id: "a" } }, { profile: { id: "b" } }];

test("変えられるのは本人だけ。担当を外れた人の分は、残りの担当が引き継ぐ", () => {
  expect(canTakeOver("a", "a", coaches)).toBe(true);
  expect(canTakeOver("b", "a", coaches)).toBe(false);
  expect(canTakeOver("c", "a", coaches)).toBe(true);
  expect(canTakeOver(null, "a", coaches)).toBe(true);
});
