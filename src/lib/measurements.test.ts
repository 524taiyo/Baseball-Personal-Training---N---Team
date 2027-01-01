import { expect, test } from "vitest";
import { changeFromFirst, parseMeasurement, toBars, type Measurement } from "./measurements";

const records: Measurement[] = [80, 84, 85, 88, 90, 92, 95].map((speed, index) => ({
  measured_on: `2027-01-0${index + 1}`,
  current_speed_kmh: speed,
  weight_kg: 42,
}));

test("新しい6件を古い順に並べ、高さは0からの割合にする", () => {
  const { bars, targetHeight } = toBars(records, "current_speed_kmh", 100);
  expect(bars.map(({ value }) => value)).toEqual([84, 85, 88, 90, 92, 95]);
  expect(bars.at(-1)!.height).toBe(95);
  expect(targetHeight).toBe(100);
  // 目標を超えたら、超えた記録をいちばん高くする
  expect(toBars(records, "current_speed_kmh", 76).targetHeight).toBe(80);
  expect(toBars(records, "weight_kg").bars[0]!.height).toBe(100);
});

test("最初の記録からの変化を、符号付きで出す", () => {
  expect(changeFromFirst(records, "current_speed_kmh")).toBe("+15");
  expect(changeFromFirst(records.toReversed(), "current_speed_kmh")).toBe("−15");
  expect(changeFromFirst(records, "weight_kg")).toBe("±0");
  expect(changeFromFirst(records.slice(0, 1), "weight_kg")).toBeNull();
});

test("全角の数字を受け付け、範囲の外と空は項目ごとに知らせる", () => {
  const form = new FormData();
  form.set("current_speed_kmh", "９２．４６");
  form.set("weight_kg", "43");
  expect(parseMeasurement(form)).toEqual({ values: { current_speed_kmh: 92.5, weight_kg: 43 } });
  form.set("current_speed_kmh", "900");
  form.set("weight_kg", "");
  const { errors } = parseMeasurement(form);
  expect(errors?.current_speed_kmh).toContain("30〜170km/h");
  expect(errors?.weight_kg).toBe("体重を入力してください。");
});
