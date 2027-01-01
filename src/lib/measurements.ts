import { numberFields } from "./player-form";

export type Measurement = { measured_on: string; current_speed_kmh: number; weight_kg: number };
export type MeasureField = "current_speed_kmh" | "weight_kg";

/** グラフに出す件数。幅の狭いスマホでも、数字が重ならない数 */
export const SHOWN_RECORDS = 6;

export type Bar = { date: string; value: number; height: number };

/**
 * 新しい SHOWN_RECORDS 件を、古い順の棒にする。高さは0から始まる割合（%）。
 * 途中から始めると、小さな差が大きく見えてしまうため
 */
export function toBars(records: Measurement[], field: MeasureField, target?: number | null) {
  const shown = records.slice(-SHOWN_RECORDS);
  const max = Math.max(target ?? 0, ...shown.map((record) => record[field]));
  const percent = (value: number) => Math.round((value / max) * 1000) / 10;
  return {
    bars: shown.map((record): Bar => ({
      date: record.measured_on,
      value: record[field],
      height: percent(record[field]),
    })),
    targetHeight: target ? percent(target) : null,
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
