import Link from "next/link";
import { EmptyCard } from "@/components/ui";
import { formatDate, groupAssignments, todayInTokyo } from "@/lib/assignments";
import { listCoachPlayers, listUnreviewed } from "@/lib/queries";
import { formatDateTime } from "@/lib/submissions";
import { requireRole } from "@/lib/viewer";

export default async function CoachPage() {
  const viewer = await requireRole("coach");
  const [allPlayers, waiting] = await Promise.all([
    listCoachPlayers(viewer.id),
    listUnreviewed(viewer.id),
  ]);
  const players = allPlayers.filter((player) => !player.ended_at);
  const ended = allPlayers.filter((player) => player.ended_at);
  const today = todayInTokyo();
  return (
    <div className="space-y-6">
      {waiting.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold">未確認の動画（{waiting.length}件）</h2>
          <ul className="card divide-y divide-slate-200">
            {waiting.map(({ id, menu_id, created_at, menu, player }) => (
              <li key={id}>
                <Link
                  href={`/coach/players/${player.id}/videos/${menu_id}`}
                  className="block py-3 hover:bg-slate-50"
                >
                  <span className="block font-bold text-brand underline">
                    {player.name}：{menu?.name}
                  </span>
                  <span className="text-sm text-slate-600">{formatDateTime(created_at)}に提出</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">担当選手</h1>
        <Link href="/coach/players/new" className="btn-primary">
          選手を登録する
        </Link>
      </div>
      {players.length === 0 && (
        <EmptyCard title="担当選手はまだいません">
          「選手を登録する」から、最初の選手を登録してください。
        </EmptyCard>
      )}
      <ul className="space-y-4">
        {players.map((player) => {
          const { active, upcoming } = groupAssignments(player.assignments, today);
          const next = upcoming[0];
          return (
            <li key={player.id}>
              <Link href={`/coach/players/${player.id}`} className="card block hover:border-brand">
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-lg font-bold">{player.name}</span>
                  <span
                    className={`rounded-md px-2 py-1 text-sm font-bold ${
                      active ? "bg-brand-soft text-brand-dark" : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {player.consents.length === 0
                      ? "同意待ち"
                      : active
                        ? `配信中（${formatDate(active.end_date)}まで）`
                        : next
                          ? `配信予定（${formatDate(next.start_date)}から）`
                          : "配信なし"}
                  </span>
                </span>
                <span className="mt-1 block text-sm text-slate-600">
                  {player.positions?.join("、") ?? "プロフィール未入力"}
                </span>
                {player.issues.length > 0 && (
                  <span className="mt-2 block text-slate-700">
                    課題：{player.issues.map((issue) => issue.description).join("、")}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
      {ended.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold">指導を終了した選手</h2>
          <ul className="card divide-y divide-slate-200">
            {ended.map(({ id, name }) => (
              <li key={id}>
                <Link
                  href={`/coach/players/${id}`}
                  className="flex min-h-11 items-center font-bold text-brand underline"
                >
                  {name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
