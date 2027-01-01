import Link from "next/link";
import { Board, BoardStats } from "@/components/board";
import { PushPrompt } from "@/components/push/push-prompt";
import { SideNav } from "@/components/side-nav";
import { Chevron, EmptyCard } from "@/components/ui";
import { daysLeft, formatDate, groupAssignments, todayInTokyo } from "@/lib/assignments";
import { listCoachPlayers, listUnreadPlayers, listUnreviewed } from "@/lib/queries";
import { formatDateTime } from "@/lib/submissions";
import { requireRole } from "@/lib/viewer";

const rowClass = "flex min-h-16 items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50";

export default async function CoachPage() {
  const viewer = await requireRole("coach");
  const [allPlayers, videos, unread] = await Promise.all([
    listCoachPlayers(viewer.id),
    listUnreviewed(viewer.id),
    listUnreadPlayers(viewer.id),
  ]);
  const ended = allPlayers.filter((player) => player.ended_at);
  const today = todayInTokyo();
  const players = allPlayers
    .filter((player) => !player.ended_at)
    .map((player) => {
      const { active, upcoming } = groupAssignments(
        player.assignments.filter(({ coach_id }) => coach_id === viewer.id),
        today,
      );
      const next = upcoming[0];
      const current = active[0];
      if (player.consents.length === 0) {
        return { ...player, status: "同意待ち", idle: false, order: "9" };
      }
      if (current) {
        const status = daysLeft(current.end_date, today);
        return { ...player, status, idle: false, order: `1${current.end_date}` };
      }
      return next
        ? { ...player, status: `${formatDate(next.start_date)}から`, idle: false, order: "2" }
        : { ...player, status: "配信なし", idle: true, order: "0" };
    })
    // 状態は自分の配信で決める。対応が要る選手を上に出す。配信のない選手、終わりが近い選手の順
    .sort((a, b) => a.order.localeCompare(b.order));
  return (
    <>
      <SideNav side="coach" />
      <div className="space-y-6 pt-6">
        <Board title="担当選手">
          <BoardStats
            stats={[
              { label: "未確認の動画", value: videos.length, hot: videos.length > 0 },
              {
                label: "配信なしの選手",
                value: players.filter(({ idle }) => idle).length,
                hot: players.some(({ idle }) => idle),
              },
              { label: "担当選手", value: players.length },
            ]}
          />
        </Board>
        <PushPrompt userId={viewer.id} text="練習動画や連絡が届いたら、スマホに通知できます。" />
        {unread.size > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-bold">新しい連絡</h2>
            <ul className="list-card">
              {allPlayers
                .filter(({ id }) => unread.has(id))
                .map(({ id, name }) => (
                  <li key={id}>
                    <Link href={`/coach/players/${id}/messages`} className={rowClass}>
                      <span className="font-bold">{name}</span>
                      <span className="shrink-0 text-sm font-bold text-alert">読む</span>
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        )}
        {videos.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-bold">返信を待っている動画</h2>
            <ul className="list-card">
              {videos.map(({ id, menu_id, created_at, menu, player }) => (
                <li key={id}>
                  <Link href={`/coach/players/${player.id}/videos/${menu_id}`} className={rowClass}>
                    <span>
                      <span className="block font-bold">{player.name}</span>
                      <span className="block text-sm text-slate-600">
                        {menu?.name}・{formatDateTime(created_at)}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-bold text-alert">見る</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="space-y-3">
          <h2 className="text-lg font-bold">選手</h2>
          {players.length === 0 ? (
            <EmptyCard title="担当選手はまだいません">
              「選手を登録する」から、最初の選手を登録してください。
            </EmptyCard>
          ) : (
            <ul className="list-card">
              {players.map((player) => (
                <li key={player.id}>
                  <Link href={`/coach/players/${player.id}`} className={rowClass}>
                    <span>
                      <span className="block text-lg font-bold">{player.name}</span>
                      <span className="block text-sm text-slate-600">
                        {[
                          player.positions?.join("、") ?? "プロフィール未入力",
                          ...player.issues.slice(0, 1).map(({ description }) => description),
                        ].join("・")}
                      </span>
                    </span>
                    <span
                      className={`flex shrink-0 items-center gap-2 text-sm font-bold ${player.idle ? "text-alert" : "text-slate-700"}`}
                    >
                      {player.status}
                      <Chevron />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link
            href="/coach/players/new"
            className={`w-full ${players.length === 0 ? "btn-primary" : "btn-secondary"}`}
          >
            選手を登録する
          </Link>
        </section>
        {ended.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-bold">指導を終了した選手</h2>
            <ul className="list-card">
              {ended.map(({ id, name }) => (
                <li key={id}>
                  <Link href={`/coach/players/${id}`} className={`${rowClass} font-bold`}>
                    {name}
                    <Chevron />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
