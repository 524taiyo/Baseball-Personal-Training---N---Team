import Link from "next/link";
import { InviteButton } from "@/components/invite-button";
import { EmptyCard, Notice } from "@/components/ui";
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
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">利用者・選手</h1>
      {deleted === "1" && <Notice>選手の情報をすべて消しました。</Notice>}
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
        <h2 className="text-lg font-bold">選手（{players.length}人）</h2>
        <Link href="/admin/players/new" className="btn-secondary">
          選手を登録する
        </Link>
        {players.length === 0 && (
          <EmptyCard title="選手はまだいません">登録すると、ここに表示されます。</EmptyCard>
        )}
        <ul className="space-y-3">
          {players.map((player) => (
            <li key={player.id}>
              <Link href={`/admin/players/${player.id}`} className="card block hover:border-brand">
                <span className="block font-bold">{player.name}</span>
                <span className="text-sm text-slate-600">
                  {player.consents.length === 0
                    ? "保護者の同意待ち"
                    : (player.positions?.join("、") ?? "プロフィール未入力")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-bold">利用者（{users.length}人）</h2>
        <ul className="space-y-3">
          {users.map((user) => (
            <li key={user.id} className="card space-y-3">
              <p>
                <span className="font-bold">{user.display_name}</span>
                <span className="ml-3 text-sm text-slate-600">
                  {user.user_roles.map(({ role }) => roleLabels[role]).join("・") || "権限なし"}
                </span>
              </p>
              <InviteButton
                target={{ kind: "password_reset", userId: user.id }}
                label="パスワード再設定リンクを発行する"
                note={`${user.display_name}さんに送るリンク`}
              />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
