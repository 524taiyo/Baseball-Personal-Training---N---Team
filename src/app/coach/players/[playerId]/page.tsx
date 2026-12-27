import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { CancelButton } from "@/components/coach/cancel-button";
import { IssueEditor } from "@/components/coach/issue-editor";
import { InviteButton } from "@/components/invite-button";
import { EndCoachingButton, EndedActions } from "@/components/photo/photo-controls";
import { AssignmentSummary } from "@/components/player/assignment-summary";
import { IssueList, PlayerProfile } from "@/components/player/player-profile";
import { DrillLinks } from "@/components/video/submissions";
import { Notice } from "@/components/ui";
import { formatPeriod, groupAssignments, todayInTokyo } from "@/lib/assignments";
import {
  getCoachPlayer,
  listAssignments,
  listSubmissions,
  listTags,
  playerFilesRemain,
  type AssignmentDetail,
} from "@/lib/queries";
import { formatDateTime } from "@/lib/submissions";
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

  const waiting = !player.ended_at && player.consents.length === 0;
  const filesRemain = player.ended_at !== null && (await playerFilesRemain(player.id));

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

  const guardians = (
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
  );

  return (
    <div className="space-y-8">
      <div>
        <BackLink href="/coach">担当選手</BackLink>
        <h1 className="text-2xl font-bold">{player.name}</h1>
      </div>
      {delivered === "1" && <Notice>{player.name}さんに練習メニューを配信しました。</Notice>}
      {canceled === "1" && <Notice>配信を取り消しました。</Notice>}
      {player.ended_at ? (
        <section className="card space-y-3">
          <h2 className="font-bold">指導を終了しています</h2>
          <p>
            {formatDateTime(player.ended_at)}に終了しました。
            {filesRemain
              ? "写真か動画の一部が、まだ消えていません。下のボタンでもう一度消してください。"
              : "写真と動画は消去済みです。その他の情報は、終了から1年後に自動で消えます。"}
          </p>
          <EndedActions playerId={player.id} filesRemain={filesRemain} />
        </section>
      ) : waiting ? (
        <section className="card space-y-3">
          <h2 className="font-bold">保護者の同意待ちです</h2>
          <ol className="list-decimal space-y-1 pl-6">
            <li>下の招待リンクを発行し、保護者に送る</li>
            <li>保護者が登録し、説明を読んで同意する</li>
            <li>プロフィール・課題・練習メニューを登録できるようになる</li>
          </ol>
        </section>
      ) : (
        <Link href={`/coach/players/${player.id}/assign`} className="btn-primary w-full">
          練習メニューを作成する
        </Link>
      )}

      {waiting && guardians}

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

      <Link href={`/coach/players/${player.id}/photos`} className="btn-secondary w-full">
        身体写真と評価を見る
      </Link>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">課題</h2>
        {waiting ? (
          <IssueList issues={player.issues} />
        ) : (
          <IssueEditor playerId={player.id} issues={player.issues} tags={await listTags()} />
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">プロフィール</h2>
        <PlayerProfile player={player} />
        <Link href={`/coach/players/${player.id}/edit`} className="btn-secondary">
          {waiting ? "名前を直す" : "プロフィールを編集する"}
        </Link>
      </section>

      {!waiting && guardians}
      {!player.ended_at && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold">指導の終了</h2>
          <EndCoachingButton playerId={player.id} playerName={player.name} />
        </section>
      )}
    </div>
  );
}
