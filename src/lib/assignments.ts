import { japanese, type Lang, type Translate } from "./i18n/translate";

export const COMMENT_MAX_LENGTH = 500;

export type Period = { start_date: string; end_date: string };
export type AssignmentLike = Period & { canceled_at: string | null };
export type AssignmentStatus = "canceled" | "upcoming" | "active" | "ended";
export type AssignmentDraft = {
  menuIds: string[];
  startDate: string;
  weeks: 1 | 2;
  comment: string;
};
export type DraftErrors = Partial<Record<"menuIds" | "startDate" | "comment", string>>;

const tokyoDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** サーバーや端末の時差設定に関わらず、日本時間の日付を YYYY-MM-DD で返す */
export function todayInTokyo(now: Date = new Date()): string {
  const parts = Object.fromEntries(
    tokyoDate.formatToParts(now).map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** 開始日を1日目として、7日間または14日間の最終日を返す */
export function endDateFor(startDate: string, weeks: 1 | 2): string {
  const date = new Date(`${startDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + weeks * 7 - 1);
  return date.toISOString().slice(0, 10);
}

/** 配信中のメニューが、あと何日で終わるか */
export function daysLeft(endDate: string, today: string): string {
  const days = Math.round((Date.parse(endDate) - Date.parse(today)) / 86_400_000);
  return days === 0 ? "今日まで" : `残り${days}日`;
}

export function formatDate(value: string, lang: Lang = "ja"): string {
  return new Intl.DateTimeFormat(lang === "en" ? "en-US" : "ja-JP", {
    timeZone: "UTC",
    month: lang === "en" ? "short" : "long",
    day: "numeric",
    weekday: "short",
  }).format(new Date(`${value}T00:00:00Z`));
}

export function formatPeriod(period: Period, lang: Lang = "ja"): string {
  const [start, end] = [period.start_date, period.end_date].map((date) => formatDate(date, lang));
  return lang === "en" ? `${start} – ${end}` : `${start}〜${end}`;
}

export function statusOf(assignment: AssignmentLike, today: string): AssignmentStatus {
  if (assignment.canceled_at) return "canceled";
  if (today < assignment.start_date) return "upcoming";
  if (today > assignment.end_date) return "ended";
  return "active";
}

/** 1人の選手の配信を、配信中（終わりが近い順）・配信予定（近い順）・過去（新しい順、取り消しを含む）に分ける */
export function groupAssignments<T extends AssignmentLike>(assignments: T[], today: string) {
  const by = (...statuses: AssignmentStatus[]) =>
    assignments.filter((assignment) => statuses.includes(statusOf(assignment, today)));
  return {
    // コーチが複数いると、配信中も複数になる
    active: by("active").sort((a, b) => a.end_date.localeCompare(b.end_date)),
    upcoming: by("upcoming").sort((a, b) => a.start_date.localeCompare(b.start_date)),
    past: by("ended", "canceled").sort((a, b) => b.start_date.localeCompare(a.start_date)),
  };
}

export function findOverlap<T extends AssignmentLike>(assignments: T[], period: Period) {
  return assignments.find(
    (assignment) =>
      !assignment.canceled_at &&
      assignment.start_date <= period.end_date &&
      period.start_date <= assignment.end_date,
  );
}

export function validateDraft(
  draft: AssignmentDraft,
  existing: AssignmentLike[],
  today: string,
  t: Translate = japanese,
): DraftErrors {
  const errors: DraftErrors = {};
  if (draft.menuIds.length === 0) {
    errors.menuIds = "練習メニューを1つ以上選んでください。";
  }
  if (!isValidDate(draft.startDate)) {
    errors.startDate = "開始日を選んでください。";
  } else if (draft.startDate < today) {
    errors.startDate = "開始日は今日以降の日付を選んでください。";
  } else {
    const overlap = findOverlap(existing, {
      start_date: draft.startDate,
      end_date: endDateFor(draft.startDate, draft.weeks),
    });
    if (overlap) {
      errors.startDate = t(
        "{period}の、自分の配信と重なっています。期間を変えるか、選手の画面で先に配信を取り消してください。",
        { period: formatPeriod(overlap, t.lang) },
      );
    }
  }
  if (draft.comment.trim().length > COMMENT_MAX_LENGTH) {
    errors.comment = `コメントは${COMMENT_MAX_LENGTH}文字以内にしてください。`;
  }
  return errors;
}

export type PreviousDraft = {
  period: Period;
  menuIds: string[];
  comment: string;
  weeks: 1 | 2;
  startDate: string;
};

/**
 * 自分が最後に配信した内容。取り消した分は除く。
 * 配信中や予定の分と期間が重ならないよう、開始日はその翌日からにする
 */
export function previousDraft(
  assignments: (Period & {
    coach_id: string | null;
    canceled_at: string | null;
    comment: string;
    items: { menu: { id: string } }[];
  })[],
  coachId: string,
  today: string,
): PreviousDraft | null {
  const last = assignments
    .filter(({ coach_id, canceled_at }) => coach_id === coachId && !canceled_at)
    .sort((a, b) => b.start_date.localeCompare(a.start_date))[0];
  if (!last) return null;
  const nextDay = new Date(Date.parse(last.end_date) + 86_400_000).toISOString().slice(0, 10);
  return {
    period: { start_date: last.start_date, end_date: last.end_date },
    menuIds: last.items.map(({ menu }) => menu.id),
    comment: last.comment,
    weeks: last.end_date === endDateFor(last.start_date, 1) ? 1 : 2,
    startDate: nextDay > today ? nextDay : today,
  };
}
