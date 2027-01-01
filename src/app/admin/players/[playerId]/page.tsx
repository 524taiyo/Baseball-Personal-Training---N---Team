import Link from "next/link";
import { notFound } from "next/navigation";
import { Board } from "@/components/board";
import { CoachEditor } from "@/components/admin/coach-editor";
import { InviteButton } from "@/components/invite-button";
import { AssignmentHistory, AssignmentSummary } from "@/components/player/assignment-summary";
import { DeletePlayerButton } from "@/components/player/player-consent";
import { IssueList, PlayerProfile } from "@/components/player/player-profile";
import { DrillLinks } from "@/components/video/submissions";
import { Chevron } from "@/components/ui";
import { getT } from "@/lib/i18n/server";
import { joinWords } from "@/lib/i18n/translate";
import { playerSummary } from "@/lib/player-form";
import { groupAssignments, todayInTokyo } from "@/lib/assignments";
import {
  getPlayer,
  listAssignments,
  listMessageThreads,
  listSubmissions,
  listUsers,
} from "@/lib/queries";
import { formatDateTime } from "@/lib/submissions";
import { requireRole } from "@/lib/viewer";

export default async function AdminPlayerPage({ params }: PageProps<"/admin/players/[playerId]">) {
  const t = await getT();
  await requireRole("admin");
  const player = await getPlayer((await params).playerId);
  if (!player) notFound();
  const today = todayInTokyo();
  const [assignments, users, threads] = await Promise.all([
    listAssignments(player.id),
    listUsers(),
    listMessageThreads(player.id),
  ]);
  const { active, upcoming } = groupAssignments(assignments, today);
  const current = [...active, ...upcoming];
  const coaches = player.coaches.flatMap(({ profile, areas }) =>
    profile ? { ...profile, areas } : [],
  );
  const others = users.filter(
    ({ id, user_roles }) =>
      user_roles.some(({ role }) => role === "coach") && !coaches.some((coach) => coach.id === id),
  );
  return (
    <div className="space-y-8">
      <Board
        title={player.name}
        back={{ href: "/admin", label: t("利用者・選手") }}
        sub={playerSummary(player, t)}
      />
      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("プロフィール")}</h2>
        {player.consents.length === 0 && <p className="font-bold">{t("保護者の同意待ちです。")}</p>}
        <PlayerProfile player={player} />
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("課題")}</h2>
        <IssueList issues={player.issues} />
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("配信中・配信予定")}</h2>
        {current.length === 0 && <p className="card text-slate-700">{t("配信はありません。")}</p>}
        {current.map((assignment) => (
          <article key={assignment.id} className="card space-y-3">
            <AssignmentSummary assignment={assignment} today={today} />
          </article>
        ))}
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("提出された動画")}</h2>
        <DrillLinks
          submissions={await listSubmissions(player.id)}
          side="admin"
          href={(menuId) => `/admin/players/${player.id}/videos/${menuId}`}
        />
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("コーチとの連絡")}</h2>
        {threads.length === 0 ? (
          <p className="card text-slate-700">{t("連絡はありません。")}</p>
        ) : (
          <ul className="list-card">
            {threads.map(({ coach_id, coach_name, last_at }) => (
              <li key={coach_id}>
                <Link
                  href={`/admin/players/${player.id}/messages/${coach_id}`}
                  className="flex min-h-12 items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50"
                >
                  <span className="font-bold">{coach_name}</span>
                  <span className="flex shrink-0 items-center gap-2 text-sm text-slate-700">
                    {formatDateTime(last_at, t.lang)}
                    <Chevron />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("過去の配信")}</h2>
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center font-bold text-brand">
            {t("過去の配信を開く")}
          </summary>
          <AssignmentHistory assignments={assignments} today={today} />
        </details>
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("担当コーチ")}</h2>
        <CoachEditor
          playerId={player.id}
          playerName={player.name}
          coaches={coaches}
          others={others}
        />
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("保護者")}</h2>
        <div className="card space-y-4">
          <p>
            {joinWords(
              player.guardians.map(({ profile }) => profile?.display_name ?? ""),
              t,
            ) || t("まだ登録されていません。")}
          </p>
          <InviteButton
            target={{ kind: "guardian", playerId: player.id }}
            label={t("保護者の招待リンクを発行する")}
            note={t("{name}さんの保護者に送るリンク", { name: player.name })}
          />
        </div>
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("情報の削除")}</h2>
        <p>
          {t(
            "保護者から削除を頼まれたときに使います。指導が終わっただけなら、担当コーチの「指導を終了する」を使ってください。",
          )}
        </p>
        <DeletePlayerButton playerId={player.id} playerName={player.name} />
      </section>
    </div>
  );
}
