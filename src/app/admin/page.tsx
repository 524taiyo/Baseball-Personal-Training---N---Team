import Link from "next/link";
import { Board, BoardStats } from "@/components/board";
import { InviteButton } from "@/components/invite-button";
import { Chevron, EmptyCard, Notice } from "@/components/ui";
import { getT } from "@/lib/i18n/server";
import { joinParts, joinWords } from "@/lib/i18n/translate";
import { listAllPlayers, listUsers } from "@/lib/queries";
import { requireRole, type Role } from "@/lib/viewer";

const roleLabels: Record<Role, string> = { admin: "管理者", coach: "コーチ", guardian: "保護者" };

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const t = await getT();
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
      <Board title={t("利用者・選手")}>
        <BoardStats
          stats={[
            { label: t("選手"), value: players.length },
            { label: t("同意待ちの選手"), value: waiting, hot: waiting > 0 },
            { label: t("利用者"), value: users.length },
          ]}
        />
      </Board>
      {deleted === "1" && <Notice>{t("選手の情報をすべて消しました。")}</Notice>}
      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("選手（{count}人）", { count: players.length })}</h2>
        <Link href="/admin/players/new" className="btn-secondary">
          {t("選手を登録する")}
        </Link>
        {players.length === 0 && (
          <EmptyCard title={t("選手はまだいません")}>
            {t("登録すると、ここに表示されます。")}
          </EmptyCard>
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
                        ? t("保護者の同意待ち")
                        : player.positions
                          ? joinWords(
                              player.positions.map((one) => t(one)),
                              t,
                            )
                          : t("プロフィール未入力")}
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
        <h2 className="text-lg font-bold">{t("コーチの招待")}</h2>
        <div className="card">
          <InviteButton
            target={{ kind: "coach" }}
            label={t("コーチの招待リンクを発行する")}
            note={t("コーチに送るリンク")}
          />
        </div>
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("利用者（{count}人）", { count: users.length })}</h2>
        <ul className="list-card">
          {users.map((user) => (
            <li key={user.id}>
              <details className="px-4 py-2">
                <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-3">
                  <span className="font-bold">{user.display_name}</span>
                  <span className="text-sm text-slate-600">
                    {joinParts(
                      user.user_roles.map(({ role }) => t(roleLabels[role])),
                      t,
                    ) || t("権限なし")}
                  </span>
                </summary>
                <div className="py-2">
                  <InviteButton
                    target={{ kind: "password_reset", userId: user.id }}
                    label={t("パスワード再設定リンクを発行する")}
                    note={t("{name}さんに送るリンク", { name: user.display_name })}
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
