import { getT } from "@/lib/i18n/server";
import Link from "next/link";
import type { ReactNode } from "react";
import { Board, BoardTabs } from "@/components/board";
import { SpeedGauge } from "@/components/speed-gauge";
import { ConsentText } from "@/components/consent-text";
import { PlayerConsentForm } from "@/components/player/player-consent";
import { PushPrompt } from "@/components/push/push-prompt";
import { EmptyCard, Notice } from "@/components/ui";
import { PLAYER_CONSENT_VERSION, playerConsentText } from "@/lib/consent";
import { playerSummary } from "@/lib/player-form";
import { listGuardianPlayers, type GuardianPlayer } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

const tabs = [
  { path: "/family", label: "練習" },
  { path: "/family/history", label: "これまで" },
  { path: "/family/videos", label: "動画" },
  { path: "/family/messages", label: "連絡" },
  { path: "/family/profile", label: "情報" },
] as const;

/** 保護者・選手の画面で共通の、選手とページの切り替え */
export async function FamilyFrame({
  path,
  requested,
  children,
}: {
  path: (typeof tabs)[number]["path"];
  requested: string | string[] | undefined;
  children: (player: GuardianPlayer) => Promise<ReactNode>;
}) {
  const t = await getT();
  const viewer = await requireRole("guardian");
  const players = await listGuardianPlayers(viewer.id);
  const player = players.find(({ id }) => id === requested) ?? players[0];
  // 終了した選手には、いまから同意を求めない
  const waiting = player && !player.ended_at && player.consents.length === 0;
  if (!player) {
    return (
      <EmptyCard title={t("選手がまだ登録されていません")}>
        {t("コーチから届いた招待リンクを開いてください。")}
      </EmptyCard>
    );
  }
  return (
    <div className="space-y-6">
      <Board
        title={t("{name}さんの練習", { name: player.name })}
        sub={waiting ? undefined : playerSummary(player, t)}
        top={
          players.length > 1 && (
            <nav
              aria-label={t("選手の切り替え")}
              className="grid grid-cols-2 gap-2 pt-3 sm:grid-cols-4"
            >
              {players.map(({ id, name }) => (
                <Link
                  key={id}
                  href={`${path}?player=${id}`}
                  aria-current={id === player.id ? "true" : undefined}
                  className={`flex min-h-11 items-center justify-center rounded-lg border px-2 text-sm font-bold ${
                    id === player.id
                      ? "border-accent text-accent"
                      : "border-white/40 text-board-sub hover:bg-white/10"
                  }`}
                >
                  {name}
                </Link>
              ))}
            </nav>
          )
        }
      >
        {!waiting && (
          <>
            {/* ほかの画面では、内容が早く見えるように省く */}
            {path === "/family" && (
              <SpeedGauge speed={player.current_speed_kmh} target={player.target_speed_kmh} />
            )}
            <BoardTabs
              label={t("ページの切り替え")}
              tabs={tabs.map((tab) => ({
                // 「連絡」は、そのまま最初のコーチとの連絡を開く
                href: `${tab.path}${
                  tab.path === "/family/messages" && player.coaches[0]
                    ? `/${player.coaches[0].coach_id}`
                    : ""
                }?player=${player.id}`,
                label: t(tab.label),
                current: tab.path === path,
              }))}
            />
          </>
        )}
      </Board>
      {waiting ? (
        <section className="card space-y-4">
          <h2 className="text-lg font-bold">{t("はじめに読んでください")}</h2>
          <p>
            {t(
              "{name}さんの情報を登録する前に、保護者の同意が必要です。次の説明を読んでください。",
              { name: player.name },
            )}
          </p>
          <ConsentText
            version={PLAYER_CONSENT_VERSION}
            sections={playerConsentText(PLAYER_CONSENT_VERSION, t.lang)}
          />
          <PlayerConsentForm key={player.id} playerId={player.id} playerName={player.name} />
        </section>
      ) : (
        <>
          {player.ended_at && (
            <Notice>
              {t("指導は終了しました。動画は消去し、その他の情報は終了から1年後に消えます。")}
            </Notice>
          )}
          {!player.ended_at && !player.positions && (
            <section className="card space-y-3">
              <h2 className="font-bold">{t("プロフィールを入力してください")}</h2>
              <p>{t("身長や球速などを入れると、コーチが練習メニューを選びやすくなります。")}</p>
              <Link
                href={`/family/profile/edit?player=${player.id}`}
                className="btn-primary w-full"
              >
                {t("プロフィールを入力する")}
              </Link>
            </section>
          )}
          {path === "/family" && !player.ended_at && (
            <PushPrompt
              userId={viewer.id}
              text={t("練習メニューや連絡が届いたら、スマホに通知できます。")}
            />
          )}
          {await children(player)}
        </>
      )}
    </div>
  );
}
