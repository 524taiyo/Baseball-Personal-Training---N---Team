import { describe, expect, it } from "vitest";
import { safeNextPath, validateAccount } from "./account-form";
import { parsePlayer } from "./player-form";

function form(values: Record<string, string | string[]>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) {
    [value].flat().forEach((item) => data.append(key, item));
  }
  return data;
}
const player = {
  name: " 見本 選手 ",
  positions: ["投手", "外野手"],
  throws: "right",
  bats: "both",
  height_cm: "１５０．５",
  weight_kg: "42",
  current_speed_kmh: "90",
  target_speed_kmh: "100",
};

describe("選手の入力", () => {
  it("全角の数字と前後の空白を整える", () => {
    expect(parsePlayer(form(player))).toEqual({
      values: {
        name: "見本 選手",
        positions: ["投手", "外野手"],
        throws: "right",
        bats: "both",
        height_cm: 150.5,
        weight_kg: 42,
        current_speed_kmh: 90,
        target_speed_kmh: 100,
        injury_notes: "",
      },
    });
  });
  it("空なら、怪我以外のすべての項目を知らせる", () => {
    expect(Object.keys(parsePlayer(form({})).errors!).sort()).toEqual(
      [...Object.keys(player)].sort(),
    );
  });
  it("範囲外・数字でない値・選択肢にない値を拒否する", () => {
    const { errors } = parsePlayer(
      form({ ...player, height_cm: "15", weight_kg: "abc", throws: "toString", positions: "監督" }),
    );
    expect(Object.keys(errors!).sort()).toEqual(["height_cm", "positions", "throws", "weight_kg"]);
  });
});

describe("アカウント", () => {
  it("入力の不備を項目ごとに知らせる", () => {
    expect(validateAccount({ name: "", email: "a@b", password: "short" })).toEqual({
      name: expect.any(String),
      email: expect.any(String),
      password: expect.any(String),
    });
    expect(validateAccount({ name: "a", email: "a@example.com", password: "12345678" })).toEqual({});
  });
  it("ログイン後に外部サイトへ移動させない", () => {
    expect(safeNextPath("/family?player=1")).toBe("/family?player=1");
    for (const path of ["https://example.com", "//example.com", "/\\example.com", "/\t/example.com", null]) {
      expect(safeNextPath(path)).toBe("/");
    }
  });
});
