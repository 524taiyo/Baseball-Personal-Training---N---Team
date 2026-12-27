import Link from "next/link";
import { daysLeft, formatPeriod, groupAssignments, statusOf } from "@/lib/assignments";
import type { AssignmentDetail } from "@/lib/queries";

/** 誰の配信・返信・評価か。担当を外れたコーチの名前は、権限がなく出ない */
export function CoachName({ profile }: { profile: { display_name: string } | null }) {
  return profile && <p className="text-sm text-slate-600">コーチ：{profile.display_name}</p>;
}

/** 配信1件の内容。itemHref を渡すと、メニュー名が詳細へのリンクになる */
export function AssignmentSummary({
  assignment,
  today,
  itemHref,
}: {
  assignment: AssignmentDetail;
  today: string;
  itemHref?: (itemId: string) => string;
}) {
  return (
    <>
      <div>
        <h3 className="flex flex-wrap items-baseline justify-between gap-x-3 font-bold">
          {formatPeriod(assignment)}
          {statusOf(assignment, today) === "active" && (
            <span className="text-sm text-slate-700">{daysLeft(assignment.end_date, today)}</span>
          )}
        </h3>
        <CoachName profile={assignment.coach} />
      </div>
      {assignment.canceled_at && (
        <p className="text-sm font-bold text-red-700">取り消した配信（保護者には表示されません）</p>
      )}
      <ul className="list-disc space-y-1 pl-5">
        {assignment.items.map((item) => (
          <li key={item.id}>
            {itemHref ? (
              <Link
                href={itemHref(item.id)}
                className="inline-flex min-h-11 items-center font-bold text-brand underline"
              >
                {item.menu?.name}
              </Link>
            ) : (
              item.menu?.name
            )}
          </li>
        ))}
      </ul>
      {assignment.comment && (
        <div>
          <h4 className="text-sm font-bold text-slate-600">コーチのコメント</h4>
          <p className="whitespace-pre-wrap">{assignment.comment}</p>
        </div>
      )}
    </>
  );
}

export function AssignmentHistory({
  assignments,
  today,
  itemHref,
}: {
  assignments: AssignmentDetail[];
  today: string;
  itemHref?: (itemId: string) => string;
}) {
  const { past } = groupAssignments(assignments, today);
  if (past.length === 0) {
    return <p className="card text-slate-700">過去の配信はまだありません。</p>;
  }
  return (
    <ul className="space-y-4">
      {past.map((assignment) => (
        <li key={assignment.id} className="card space-y-3">
          <AssignmentSummary assignment={assignment} today={today} itemHref={itemHref} />
        </li>
      ))}
    </ul>
  );
}
