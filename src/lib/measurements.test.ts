import { expect, test } from "vitest";
import { changeFromFirst, parseMeasurement, toLines, type Measurement } from "./measurements";

const records: Measurement[] = [80, 84, 85, 88, 90, 92, 95].map((speed, index) => ({
  measured_on: `2027-01-0${index + 1}`,
  current_speed_kmh: speed,
  weight_kg: 42,
}));

test("新しい6件を古い順に並べ、球速を上、体重を下に置く", () => {
  const { points, targetY } = toLines(records, 100);
  expect(points.map((point) => point.current_speed_kmh)).toEqual([84, 85, 88, 90, 92, 95]);
  expect(targetY).toBe(100);
  expect(points.every(({ weightY }) => weightY === 0)).toBe(true);
  expect(points[0]!.speedY).toBe(16);
  // 目標を超えたら、超えた記録がいちばん上になる
  const over = toLines(records, 90);
  expect(over.points.at(-1)!.speedY).toBe(100);
  expect(over.targetY).toBe(over.points[3]!.speedY);
});

test("球速と体重が同じ割合で変われば、同じ傾きになる", () => {
  const grown = [
    { measured_on: "2027-01-01", current_speed_kmh: 80, weight_kg: 40 },
    { measured_on: "2027-02-01", current_speed_kmh: 88, weight_kg: 44 },
  ];
  const [a, b] = toLines(grown, 100).points;
  expect(b!.speedY - a!.speedY).toBeCloseTo(b!.weightY - a!.weightY, 0);
  expect(b!.weightY).toBeGreaterThan(0);
  expect(a!.speedY).toBeGreaterThan(b!.weightY);
});

test("1件だけでも位置が決まる", () => {
  const { points } = toLines(records.slice(0, 1), null);
  expect(points).toMatchObject([{ x: 50, speedY: 100, weightY: 0 }]);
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
