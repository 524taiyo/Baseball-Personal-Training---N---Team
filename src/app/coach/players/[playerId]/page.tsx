import Link from "next/link";
import { notFound } from "next/navigation";
import { CancelButton } from "@/components/coach/cancel-button";
import { Guardians } from "@/components/coach/guardians";
import { IssueEditor } from "@/components/coach/issue-editor";
import { EndedCard, PlayerBoard } from "@/components/coach/player-board";
import { Growth } from "@/components/growth/growth";
import { AssignmentSummary } from "@/components/player/assignment-summary";
import { IssueList } from "@/components/player/player-profile";
import { Notice } from "@/components/ui";
import { formatPeriod, groupAssignments, todayInTokyo } from "@/lib/assignments";
import { canTakeOver } from "@/lib/coaches";
import { getT } from "@/lib/i18n/server";
import { getCoachPlayer, listAssignments, listTags, type AssignmentDetail } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function PlayerPage({
  params,
  searchParams,
}: PageProps<"/coach/players/[playerId]">) {
  const t = await getT();
  const viewer = await requireRole("coach");
  const player = await getCoachPlayer(viewer.id, (await params).playerId);
  if (!player) notFound();
  const [assignments, tags, { delivered, canceled }] = await Promise.all([
    listAssignments(player.id),
    listTags(),
    searchParams,
  ]);
  const today = todayInTokyo();
  const { active, upcoming } = groupAssignments(assignments, today);
  const waiting = !player.ended_at && player.consents.length === 0;

  const card = (assignment: AssignmentDetail) => (
    <article key={assignment.id} className="card space-y-4">
      <AssignmentSummary assignment={assignment} today={today} />
      {canTakeOver(assignment.coach_id, viewer.id, player.coaches) && (
        <CancelButton
          playerId={player.id}
          assignmentId={assignment.id}
          period={formatPeriod(assignment, t.lang)}
        />
      )}
    </article>
  );

  return (
    <div className="space-y-6">
      <PlayerBoard player={player} current="" />
      {delivered === "1" && (
        <Notice>{t("{name}さんに練習メニューを配信しました。", { name: player.name })}</Notice>
      )}
      {canceled === "1" && <Notice>{t("配信を取り消しました。")}</Notice>}
      <EndedCard player={player} />
      {waiting && (
        <>
          <section className="card space-y-3">
            <h2 className="font-bold">{t("保護者の同意待ちです")}</h2>
            <ol className="list-decimal space-y-1 pl-6">
              <li>{t("下の招待リンクを発行し、保護者に送る")}</li>
              <li>{t("保護者が登録し、説明を読んで同意する")}</li>
              <li>{t("プロフィール・課題・練習メニューを登録できるようになる")}</li>
            </ol>
          </section>
          <Guardians player={player} />
        </>
      )}
      {!player.ended_at && !waiting && (
        <Link href={`/coach/players/${player.id}/assign`} className="btn-primary w-full text-lg">
          {t("練習メニューを作成する")}
        </Link>
      )}

      {!waiting && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold">{t("配信中のメニュー")}</h2>
          {active.map(card)}
          {active.length === 0 && (
            <p className="card text-slate-700">{t("配信中のメニューはありません。")}</p>
          )}
        </section>
      )}
      {upcoming.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold">{t("配信予定のメニュー")}</h2>
          {upcoming.map(card)}
        </section>
      )}
      {!waiting && (
        <Link href={`/coach/players/${player.id}/history`} className="btn-secondary w-full">
          {t("過去の配信を見る")}
        </Link>
      )}

      {!waiting && <Growth player={player} />}

      {(!waiting || player.issues.length > 0) && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold">{t("課題")}</h2>
          {waiting ? (
            <IssueList issues={player.issues} />
          ) : (
            <IssueEditor playerId={player.id} issues={player.issues} tags={tags} />
          )}
        </section>
      )}
    </div>
  );
}
