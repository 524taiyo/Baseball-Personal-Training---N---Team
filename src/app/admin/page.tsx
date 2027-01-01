import Link from "next/link";
import { Board, BoardStats } from "@/components/board";
import { InviteButton } from "@/components/invite-button";
import { Chevron, EmptyCard, Notice } from "@/components/ui";
import { listAllPlayers, listUsers } from "@/lib/queries";
import { requireRole, type Role } from "@/lib/viewer";

const roleLabels: Record<Role, string> = { admin: "管理者", coach: "コーチ", guardian: "保護者" };

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  await requireRole("admin");
  const [users, players, { deleted }] = await Promise.all([
    listUsers(),
    listAllPlayers(),
    searchParams,
  ]);
  const waiting = players.filter(
    (player) => !player.ended_at && player.consents.length === 0,
  ).length;
  return (
    <div className="space-y-8">
      <Board title="利用者・選手">
        <BoardStats
          stats={[
            { label: "選手", value: players.length },
            { label: "同意待ちの選手", value: waiting, hot: waiting > 0 },
            { label: "利用者", value: users.length },
          ]}
        />
      </Board>
      {deleted === "1" && <Notice>選手の情報をすべて消しました。</Notice>}
      <section className="space-y-3">
        <h2 className="text-lg font-bold">選手（{players.length}人）</h2>
        <Link href="/admin/players/new" className="btn-secondary">
          選手を登録する
        </Link>
        {players.length === 0 && (
          <EmptyCard title="選手はまだいません">登録すると、ここに表示されます。</EmptyCard>
        )}
        {players.length > 0 && (
          <ul className="list-card">
            {players.map((player) => (
              <li key={player.id}>
                <Link
                  href={`/admin/players/${player.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50"
                >
                  <span>
                    <span className="block font-bold">{player.name}</span>
                    <span className="text-sm text-slate-600">
                      {player.consents.length === 0
                        ? "保護者の同意待ち"
                        : (player.positions?.join("、") ?? "プロフィール未入力")}
                    </span>
                  </span>
                  <Chevron />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-bold">コーチの招待</h2>
        <div className="card">
          <InviteButton
            target={{ kind: "coach" }}
            label="コーチの招待リンクを発行する"
            note="コーチに送るリンク"
          />
        </div>
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-bold">利用者（{users.length}人）</h2>
        <ul className="list-card">
          {users.map((user) => (
            <li key={user.id}>
              <details className="px-4 py-2">
                <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-3">
                  <span className="font-bold">{user.display_name}</span>
                  <span className="text-sm text-slate-600">
                    {user.user_roles.map(({ role }) => roleLabels[role]).join("・") || "権限なし"}
                  </span>
                </summary>
                <div className="py-2">
                  <InviteButton
                    target={{ kind: "password_reset", userId: user.id }}
                    label="パスワード再設定リンクを発行する"
                    note={`${user.display_name}さんに送るリンク`}
                  />
                </div>
              </details>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
