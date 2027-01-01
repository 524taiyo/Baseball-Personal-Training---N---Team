import Link from "next/link";
import { CoachName } from "@/components/player/assignment-summary";
import { Chevron } from "@/components/ui";
import { getT } from "@/lib/i18n/server";
import type { Submission } from "@/lib/queries";
import { formatDateTime, groupByMenu, isUnread, isUnreviewed } from "@/lib/submissions";
import { DeleteSubmissionButton, FeedbackForm, MarkRead } from "./feedback-form";
import { SubmissionVideo } from "./submission-video";

type Side = "coach" | "family" | "admin";

/** 1つのドリルへの提出。最新と前回の動画を並べ、その下に返信を新しい順で出す */
export async function Submissions({
  submissions,
  side,
  canReply = () => false,
}: {
  submissions: Submission[];
  side: Side;
  /** コーチが返信を書ける（直せる）提出か */
  canReply?: (submission: Submission) => boolean;
}) {
  const t = await getT();
  if (submissions.length === 0) {
    return <p className="card text-slate-700">{t("提出された動画はまだありません。")}</p>;
  }
  const withVideo = submissions.filter(({ storage_path }) => storage_path);
  const label = (submission: Submission) =>
    t(["最新", "前回"][withVideo.indexOf(submission)] ?? "以前");
  return (
    <div className="space-y-4">
      {side === "family" && <MarkRead ids={submissions.filter(isUnread).map(({ id }) => id)} />}
      {withVideo.length > 0 && (
        <ul className={`grid gap-3 ${withVideo.length > 1 ? "grid-cols-2" : "max-w-sm"}`}>
          {withVideo.map((submission) => (
            <li key={submission.id} className="space-y-1">
              <p className="font-bold">{label(submission)}</p>
              <p className="text-sm text-slate-600">
                {formatDateTime(submission.created_at, t.lang)}
              </p>
              {submission.url ? (
                <SubmissionVideo
                  url={submission.url}
                  label={t("{label}の動画", { label: label(submission) })}
                />
              ) : (
                <p className="card text-sm">{t("動画を読み込めませんでした。")}</p>
              )}
            </li>
          ))}
        </ul>
      )}
      <ul className="space-y-3">
        {submissions.map((submission) => (
          <li key={submission.id} className="card space-y-3">
            {submission.storage_path && canReply(submission) ? (
              <FeedbackForm
                id={submission.id}
                label={label(submission)}
                feedback={submission.feedback}
              />
            ) : (
              <div>
                <p className="font-bold">
                  {label(submission)}
                  <span className="ml-2 text-sm font-normal text-slate-600">
                    {t("{date}に提出", { date: formatDateTime(submission.created_at, t.lang) })}
                  </span>
                </p>
                <p className="mt-1 whitespace-pre-wrap">
                  {submission.feedback ?? (
                    <span className="text-slate-700">
                      {submission.storage_path
                        ? t("コーチの返信を待っています。")
                        : t("返信はありません。")}
                    </span>
                  )}
                </p>
                {submission.feedback !== null && <CoachName profile={submission.replier} />}
              </div>
            )}
            {side === "family" && submission.storage_path && (
              <DeleteSubmissionButton
                id={submission.id}
                label={label(submission)}
                hasFeedback={submission.feedback !== null}
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** 提出のあるドリルの一覧 */
export async function DrillLinks({
  submissions,
  side,
  href,
}: {
  submissions: Omit<Submission, "url">[];
  side: Side;
  href: (menuId: string) => string;
}) {
  const t = await getT();
  const groups = groupByMenu(submissions);
  if (groups.length === 0) {
    return <p className="card text-slate-700">{t("提出された動画はまだありません。")}</p>;
  }
  return (
    <ul className="space-y-3">
      {groups.map((group) => {
        const latest = group[0]!;
        const unread = side === "family" && group.some(isUnread);
        const waiting = group.filter(isUnreviewed).length;
        return (
          <li key={latest.menu_id}>
            <Link
              href={href(latest.menu_id)}
              className="card flex items-center justify-between gap-3 hover:border-brand"
            >
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold">{latest.menu?.name}</span>
                  <span
                    className={`rounded-md px-2 py-1 text-sm font-bold ${
                      unread || (side !== "family" && waiting > 0)
                        ? "bg-brand-soft text-brand-dark"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {unread
                      ? t("新しい返信")
                      : waiting === 0
                        ? t("確認済み")
                        : side === "family"
                          ? t("返信待ち")
                          : t("未確認{waiting}件", { waiting })}
                  </span>
                </span>
                <span className="text-sm text-slate-600">
                  {t("最後の提出：{date}", { date: formatDateTime(latest.created_at, t.lang) })}
                </span>
              </span>
              <Chevron />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
