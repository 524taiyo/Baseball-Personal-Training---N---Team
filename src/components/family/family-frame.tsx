import Link from "next/link";
import type { ReactNode } from "react";
import { EmptyCard, Notice } from "@/components/ui";
import { listGuardianPlayers } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

const tabs = [
  { path: "/family", label: "いまの練習" },
  { path: "/family/history", label: "これまで" },
  { path: "/family/videos", label: "動画" },
  { path: "/family/photos", label: "写真" },
  { path: "/family/profile", label: "プロフィール" },
] as const;

/** 保護者・選手の画面で共通の、選手とページの切り替え */
export async function FamilyFrame({
  path,
  requested,
  children,
}: {
  path: (typeof tabs)[number]["path"];
  requested: string | string[] | undefined;
  children: (player: { id: string; name: string; ended_at: string | null }) => Promise<ReactNode>;
}) {
  const viewer = await requireRole("guardian");
  const players = await listGuardianPlayers(viewer.id);
  const player = players.find(({ id }) => id === requested) ?? players[0];
  if (!player) {
    return (
      <EmptyCard title="選手がまだ登録されていません">
        コーチから届いた招待リンクを開いてください。
      </EmptyCard>
    );
  }
  return (
    <div className="space-y-6">
      {players.length > 1 && (
        <nav aria-label="選手の切り替え" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {players.map(({ id, name }) => (
            <Link
              key={id}
              href={`${path}?player=${id}`}
              aria-current={id === player.id ? "true" : undefined}
              className={`flex min-h-11 items-center justify-center rounded-lg border px-2 text-sm font-bold ${
                id === player.id
                  ? "border-brand bg-brand text-white"
                  : "border-slate-300 bg-white hover:bg-slate-100"
              }`}
            >
              {name}
            </Link>
          ))}
        </nav>
      )}
      <h1 className="text-2xl font-bold">{player.name}さんの練習</h1>
      <nav aria-label="ページの切り替え" className="flex border-b border-slate-300">
        {tabs.map((tab) => (
          <Link
            key={tab.path}
            href={`${tab.path}?player=${player.id}`}
            aria-current={tab.path === path ? "page" : undefined}
            className={`flex min-h-11 flex-auto items-center justify-center border-b-4 text-sm font-bold ${
              tab.path === path
                ? "border-brand text-brand-dark"
                : "border-transparent text-slate-600 hover:bg-slate-100"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      {player.ended_at && (
        <Notice>
          指導は終了しました。写真と動画は消去し、その他の情報は終了から1年後に消えます。
        </Notice>
      )}
      {await children(player)}
    </div>
  );
}
