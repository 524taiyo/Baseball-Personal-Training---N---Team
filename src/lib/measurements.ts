import { numberFields } from "./player-form";

export type Measurement = { measured_on: string; current_speed_kmh: number; weight_kg: number };
export type MeasureField = "current_speed_kmh" | "weight_kg";

/** グラフに出す件数。幅の狭いスマホでも、数字が重ならない数 */
export const SHOWN_RECORDS = 6;

/** 球速の線と体重の線のあいだの、最小のすき間（%） */
const GAP = 16;
/** 変化が小さいときに、差を大きく見せすぎないための下限（%） */
const MIN_RANGE = 10;

/**
 * 新しい SHOWN_RECORDS 件を、1つのグラフの2本の線にする。位置は下からの割合（%）。
 * 単位が違うので、どちらも最初の点からの変化の割合で描く。同じ割合で変われば、同じ傾きになる。
 * 線が重ならないよう、球速を上、体重を下に置く
 */
export function toLines(records: Measurement[], target: number | null) {
  const shown = records.slice(-SHOWN_RECORDS);
  const first = shown[0]!;
  const speed = (value: number) => (value / first.current_speed_kmh - 1) * 100;
  const weight = (value: number) => (value / first.weight_kg - 1) * 100;
  const speeds = shown.map((record) => speed(record.current_speed_kmh));
  const weights = shown.map((record) => weight(record.weight_kg));
  const top = Math.max(...speeds, target ? speed(target) : 0);
  const bottom = Math.min(...weights);
  const range = top - Math.min(...speeds) + Math.max(...weights) - bottom;
  const scale = (100 - GAP) / Math.max(range, MIN_RANGE);
  const round = (value: number) => Math.round(value * 10) / 10;
  const speedY = (value: number) => round(100 - (top - value) * scale);
  return {
    points: shown.map((record, index) => ({
      ...record,
      x: round(((index + 0.5) / shown.length) * 100),
      speedY: speedY(speeds[index]!),
      weightY: round((weights[index]! - bottom) * scale),
    })),
    targetY: target ? speedY(speed(target)) : null,
  };
}

/** 最初の記録からの変化。1件だけなら null */
export function changeFromFirst(records: Measurement[], field: MeasureField): string | null {
  if (records.length < 2) return null;
  const change = Math.round((records.at(-1)![field] - records[0]![field]) * 10) / 10;
  if (change === 0) return "±0";
  return change > 0 ? `+${change}` : `−${Math.abs(change)}`;
}

export type MeasureErrors = Partial<Record<MeasureField, string>>;

/** 全角の数字も受け付け、小数第1位にそろえる。範囲はプロフィールと同じ */
export function parseMeasurement(form: FormData) {
  const errors: MeasureErrors = {};
  const values = { current_speed_kmh: 0, weight_kg: 0 };
  for (const { name, label, unit, min, max } of numberFields) {
    if (name !== "current_speed_kmh" && name !== "weight_kg") continue;
    const raw = String(form.get(name) ?? "")
      .trim()
      .normalize("NFKC");
    const value = Math.round(Number(raw) * 10) / 10;
    if (!raw) errors[name] = `${label}を入力してください。`;
    else if (!(value >= min && value <= max)) {
      errors[name] = `${label}は${min}〜${max}${unit}の数字で入力してください。`;
    }
    values[name] = value;
  }
  return Object.keys(errors).length > 0 ? { errors } : { values };
}
