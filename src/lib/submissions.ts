import type { Lang } from "./i18n/translate";

export const MAX_SECONDS = 10;
// 「10秒」で撮った動画は10秒を少し超えるため、わずかに余裕を持たせる
const SECONDS_TOLERANCE = 0.5;
// 保存場所（Supabase Storage）の設定と同じ
export const MAX_BYTES = 50 * 1024 * 1024;

const contentTypes: Record<string, string> = {
  mp4: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
  "3gp": "video/3gpp",
  m4v: "video/x-m4v",
};

/** 動画の形式。端末によって type が空のことがあるため、ファイル名でも判定する */
export function videoFormat(file: { name: string; type: string }) {
  const type = file.type.split(";")[0]!.toLowerCase();
  const byType = Object.keys(contentTypes).find((ext) => contentTypes[ext] === type);
  const byName = file.name.split(".").pop()!.toLowerCase();
  const extension = byType ?? (type === "" && Object.hasOwn(contentTypes, byName) ? byName : undefined);
  return extension ? { extension, contentType: contentTypes[extension]! } : null;
}

type FileLike = { name: string; type: string; size: number };

/** 選んだとき。大きさは、送る前に小さくしてから調べる */
export function validateChoice(file: FileLike) {
  if (!videoFormat(file)) return "この形式は送れません。スマートフォンで撮った動画を選んでください。";
  if (file.size === 0) return "動画の中身が空です。別の動画を選んでください。";
  return null;
}

/** 送るとき */
export function validateFile(file: FileLike) {
  const problem = validateChoice(file);
  if (problem) return problem;
  if (file.size > MAX_BYTES) {
    return "動画が大きすぎます（50MBまで）。短く切るか、カメラの画質を下げて撮り直してください。";
  }
  return null;
}

export function validateDuration(seconds: number | null) {
  if (seconds === null || !Number.isFinite(seconds) || seconds <= 0) {
    return "この動画を読み取れませんでした。撮り直すか、別の動画を選んでください。";
  }
  if (seconds > MAX_SECONDS + SECONDS_TOLERANCE) {
    return `動画が${Math.ceil(seconds)}秒あります。${MAX_SECONDS}秒以内に短くしてください。`;
  }
  return null;
}

type SubmissionLike = {
  menu_id: string;
  created_at: string;
  storage_path: string | null;
  feedback: string | null;
  feedback_read_at: string | null;
};

export const isUnreviewed = (submission: SubmissionLike) =>
  submission.storage_path !== null && submission.feedback === null;

export const isUnread = (submission: SubmissionLike) =>
  submission.feedback !== null && submission.feedback_read_at === null;

/** ドリルごとにまとめる。ドリルも中身も新しい順 */
export function groupByMenu<T extends SubmissionLike>(submissions: T[]): T[][] {
  const groups = new Map<string, T[]>();
  const newestFirst = [...submissions].sort((a, b) => b.created_at.localeCompare(a.created_at));
  for (const submission of newestFirst) {
    const group = groups.get(submission.menu_id);
    if (group) group.push(submission);
    else groups.set(submission.menu_id, [submission]);
  }
  return [...groups.values()];
}

export function formatDateTime(value: string, lang: Lang = "ja"): string {
  return new Intl.DateTimeFormat(lang === "en" ? "en-US" : "ja-JP", {
    timeZone: "Asia/Tokyo",
    month: lang === "en" ? "short" : "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}
