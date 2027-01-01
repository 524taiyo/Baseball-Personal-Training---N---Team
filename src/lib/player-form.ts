import type { Enums } from "./database.types";
import { japanese, type Translate } from "./i18n/translate";

export const POSITIONS = ["投手", "捕手", "一塁手", "二塁手", "三塁手", "遊撃手", "外野手"];
export const throwsLabels: Record<Enums<"throwing_hand">, string> = {
  right: "右投げ",
  left: "左投げ",
};
export const batsLabels: Record<Enums<"batting_side">, string> = {
  right: "右打ち",
  left: "左打ち",
  both: "両打ち",
};
export const categoryLabels: Record<Enums<"menu_category">, string> = {
  technical: "技術系",
  physical: "身体系",
};

// 範囲はDBの制約と同じ
export const numberFields = [
  { name: "height_cm", label: "身長", unit: "cm", min: 100, max: 220 },
  { name: "weight_kg", label: "体重", unit: "kg", min: 15, max: 150 },
  { name: "current_speed_kmh", label: "現在の球速", unit: "km/h", min: 30, max: 170 },
  { name: "target_speed_kmh", label: "目標球速", unit: "km/h", min: 30, max: 170 },
] as const;

type NumberField = (typeof numberFields)[number]["name"];
export type PlayerValues = Record<NumberField, number> & {
  name: string;
  positions: string[];
  throws: Enums<"throwing_hand">;
  bats: Enums<"batting_side">;
  injury_notes: string;
};
/** 保護者の同意の後、最初に入力するまでは名前だけがある */
export type PlayerInitial = {
  [Key in keyof PlayerValues]: PlayerValues[Key] | null;
} & { name: string; injury_notes: string };
export type PlayerErrors = Partial<Record<keyof PlayerValues, string>>;

export function parseName(form: FormData): { name: string; error?: string } {
  const name = String(form.get("name") ?? "").trim();
  if (!name) return { name, error: "氏名を入力してください。" };
  if (name.length > 50) return { name, error: "氏名は50文字以内にしてください。" };
  return { name };
}

export function parsePlayer(
  form: FormData,
): { values: PlayerValues; errors?: undefined } | { errors: PlayerErrors } {
  const text = (name: string) => String(form.get(name) ?? "").trim();
  const errors: PlayerErrors = {};

  const { name, error: nameError } = parseName(form);
  if (nameError) errors.name = nameError;

  const positions = form
    .getAll("positions")
    .map(String)
    .filter((p) => POSITIONS.includes(p));
  if (positions.length === 0) errors.positions = "ポジションを1つ以上選んでください。";

  const throws = text("throws");
  if (!Object.hasOwn(throwsLabels, throws)) errors.throws = "投げる手を選んでください。";
  const bats = text("bats");
  if (!Object.hasOwn(batsLabels, bats)) errors.bats = "打席を選んでください。";

  const numbers = {} as Record<NumberField, number>;
  for (const { name: field, label, unit, min, max } of numberFields) {
    // 全角の数字も受け付け、小数第1位にそろえる
    const raw = text(field).normalize("NFKC");
    const value = Math.round(Number(raw) * 10) / 10;
    if (!raw) errors[field] = `${label}を入力してください。`;
    else if (!(value >= min && value <= max)) {
      errors[field] = `${label}は${min}〜${max}${unit}の数字で入力してください。`;
    }
    numbers[field] = value;
  }

  const injury_notes = text("injury_notes");
  if (injury_notes.length > 1000) errors.injury_notes = "1000文字以内にしてください。";

  if (Object.keys(errors).length > 0) return { errors };
  return {
    values: {
      name,
      positions,
      throws: throws as PlayerValues["throws"],
      bats: bats as PlayerValues["bats"],
      ...numbers,
      injury_notes,
    },
  };
}

/** 盤面に出す、選手の一行の説明 */
export function playerSummary(
  player: {
    positions: string[] | null;
    throws: keyof typeof throwsLabels | null;
    bats: keyof typeof batsLabels | null;
  },
  t: Translate = japanese,
): string {
  if (!player.positions) return t("プロフィール未入力");
  const [throws, bats] = [t(throwsLabels[player.throws!]), t(batsLabels[player.bats!])];
  return t.lang === "en"
    ? `${player.positions.map((position) => t(position)).join(", ")} · ${throws} / ${bats}`
    : `${player.positions.join("、")}・${throws}${bats}`;
}
