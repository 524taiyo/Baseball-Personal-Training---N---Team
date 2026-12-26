import { isValidDate } from "./assignments";
import type { Enums } from "./database.types";

export type Angle = Enums<"photo_angle">;
export const angles: Angle[] = ["front", "side", "back"];
export const angleLabels: Record<Angle, string> = { front: "正面", side: "横", back: "背面" };

export const EVALUATION_MAX_LENGTH = 1000;
const MAX_ORIGINAL_BYTES = 20 * 1024 * 1024;
// 縮小した後の上限。保存場所（Supabase Storage）の設定と同じ
export const MAX_STORED_BYTES = 3 * 1024 * 1024;

export function validatePhoto(file: { name: string; type: string; size: number }) {
  const isPhoto = file.type.startsWith("image/") || (!file.type && /\.(jpe?g|png|heic|heif|webp)$/i.test(file.name));
  if (!isPhoto) return "写真ではないため登録できません。写真を選んでください。";
  if (file.size === 0) return "写真の中身が空です。別の写真を選んでください。";
  if (file.size > MAX_ORIGINAL_BYTES) return "写真が大きすぎます（20MBまで）。別の写真を選んでください。";
  return null;
}

export function validateTakenOn(value: string, today: string) {
  if (!isValidDate(value) || value < "2000-01-01") return "撮影日を選んでください。";
  if (value > today) return "撮影日は今日までの日付にしてください。";
  return null;
}

/** 写真は年をまたいで比べるため、年も表示する */
export function formatTakenOn(value: string): string {
  const [year, month, day] = value.split("-").map(Number);
  return `${year}年${month}月${day}日`;
}

/**
 * JPEG から、撮影場所や機種などの付加情報を取り除く。JPEG でなければ null。
 * 表示に必要な JFIF（APP0）と色の情報（APP14）だけを残す。
 */
export function stripJpegMetadata(input: Uint8Array): Uint8Array<ArrayBuffer> | null {
  if (input[0] !== 0xff || input[1] !== 0xd8) return null;
  const parts = [input.subarray(0, 2)];
  let position = 2;
  while (position + 4 <= input.length) {
    if (input[position] !== 0xff) return null;
    const marker = input[position + 1]!;
    if (marker === 0xff) {
      position += 1; // 区切りの詰め物
      continue;
    }
    const end = position + 2 + input[position + 2]! * 256 + input[position + 3]!;
    if (end > input.length || end < position + 4) return null;
    const isExtra = (marker >= 0xe1 && marker <= 0xef && marker !== 0xee) || marker === 0xfe;
    if (!isExtra) parts.push(input.subarray(position, end));
    position = end;
    if (marker !== 0xda) continue;
    // 画像の本体。終わりの印より後ろに足されたデータは捨てる
    for (let i = position; i + 1 < input.length; i++) {
      if (input[i] !== 0xff) continue;
      const next = input[i + 1]!;
      if (next === 0xd9) {
        parts.push(input.subarray(position, i + 2));
        return concat(parts);
      }
      // 段階表示の JPEG では、本体の間に別の区切りが入る。付加情報なら受け付けない
      if ((next >= 0xe0 && next <= 0xef) || next === 0xfe) return null;
    }
    return null;
  }
  return null;
}

function concat(parts: Uint8Array[]) {
  const output = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.length;
  }
  return output;
}
