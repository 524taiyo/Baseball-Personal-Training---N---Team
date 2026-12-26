import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { CancelButton } from "@/components/coach/cancel-button";
import { IssueEditor } from "@/components/coach/issue-editor";
import { InviteButton } from "@/components/invite-button";
import { AssignmentSummary } from "@/components/player/assignment-summary";
import { PlayerProfile } from "@/components/player/player-profile";
import { DrillLinks } from "@/components/video/submissions";
import { Notice } from "@/components/ui";
import { formatPeriod, groupAssignments, todayInTokyo } from "@/lib/assignments";
import { getCoachPlayer, listAssignments, listSubmissions, listTags, type AssignmentDetail } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function PlayerPage({
  params,
  searchParams,
}: PageProps<"/coach/players/[playerId]">) {
  const viewer = await requireRole("coach");
  const player = await getCoachPlayer(viewer.id, (await params).playerId);
  if (!player) notFound();
  const { delivered, canceled } = await searchParams;
  const { active, upcoming } = groupAssignments(await listAssignments(player.id), todayInTokyo());

  const card = (assignment: AssignmentDetail) => (
    <article key={assignment.id} className="card space-y-4">
      <AssignmentSummary assignment={assignment} />
      <CancelButton
        playerId={player.id}
        assignmentId={assignment.id}
        period={formatPeriod(assignment)}
      />
    </article>
  );

  return (
    <div className="space-y-8">
      <div>
        <BackLink href="/coach">担当選手</BackLink>
        <h1 className="text-2xl font-bold">{player.name}</h1>
      </div>
      {delivered === "1" && <Notice>{player.name}さんに練習メニューを配信しました。</Notice>}
      {canceled === "1" && <Notice>配信を取り消しました。</Notice>}
      <Link href={`/coach/players/${player.id}/assign`} className="btn-primary w-full">
        練習メニューを作成する
      </Link>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">配信中のメニュー</h2>
        {active ? (
          card(active)
        ) : (
          <p className="card text-slate-700">配信中のメニューはありません。</p>
        )}
      </section>
      {upcoming.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold">配信予定のメニュー</h2>
          {upcoming.map(card)}
        </section>
      )}
      <Link href={`/coach/players/${player.id}/history`} className="btn-secondary w-full">
        過去の配信を見る
      </Link>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">提出された動画</h2>
        <DrillLinks
          submissions={await listSubmissions(player.id)}
          side="coach"
          href={(menuId) => `/coach/players/${player.id}/videos/${menuId}`}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">課題</h2>
        <IssueEditor playerId={player.id} issues={player.issues} tags={await listTags()} />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">プロフィール</h2>
        <PlayerProfile player={player} />
        <Link href={`/coach/players/${player.id}/edit`} className="btn-secondary">
          プロフィールを編集する
        </Link>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">保護者</h2>
        <div className="card space-y-4">
          {player.guardians.length === 0 && <p>まだ登録されていません。</p>}
          {player.guardians.map(
            ({ profile }) =>
              profile && (
                <div key={profile.id} className="space-y-2 border-b border-slate-200 pb-4">
                  <p className="font-bold">{profile.display_name}</p>
                  <InviteButton
                    target={{ kind: "password_reset", userId: profile.id }}
                    label="パスワード再設定リンクを発行する"
                    note={`${profile.display_name}さんに送るリンク`}
                  />
                </div>
              ),
          )}
          <InviteButton
            target={{ kind: "guardian", playerId: player.id }}
            label="保護者の招待リンクを発行する"
            note={`${player.name}さんの保護者に送るリンク`}
          />
        </div>
      </section>
    </div>
  );
}
