import { Board, BoardTabs } from "@/components/board";
import { SpeedGauge } from "@/components/speed-gauge";
import { EndedActions } from "@/components/player/coaching-controls";
import { getT } from "@/lib/i18n/server";
import { playerSummary } from "@/lib/player-form";
import { playerFilesRemain, type PlayerDetail } from "@/lib/queries";
import { formatDateTime } from "@/lib/submissions";

const tabs = [
  { path: "", label: "練習" },
  { path: "/videos", label: "動画" },
  { path: "/messages", label: "連絡" },
  { path: "/info", label: "情報" },
] as const;

/** 選手1人の画面に共通の見出しとタブ */
export async function PlayerBoard({
  player,
  current,
}: {
  player: PlayerDetail;
  current: (typeof tabs)[number]["path"];
}) {
  const t = await getT();
  return (
    <Board
      title={player.name}
      back={{ href: "/coach", label: t("担当選手") }}
      sub={playerSummary(player, t)}
    >
      {/* ほかの画面では、内容が早く見えるように省く */}
      {current === "" && (
        <SpeedGauge speed={player.current_speed_kmh} target={player.target_speed_kmh} />
      )}
      <BoardTabs
        label={t("選手の画面の切り替え")}
        tabs={tabs.map(({ path, label }) => ({
          href: `/coach/players/${player.id}${path}`,
          label: t(label),
          current: path === current,
        }))}
      />
    </Board>
  );
}

/** 指導を終了した選手に出す説明と操作 */
export async function EndedCard({ player }: { player: PlayerDetail }) {
  const t = await getT();
  if (!player.ended_at) return null;
  const filesRemain = await playerFilesRemain(player.id);
  return (
    <section className="card space-y-3">
      <h2 className="font-bold">{t("指導を終了しています")}</h2>
      <p>
        {t("{date}に終了しました。", { date: formatDateTime(player.ended_at, t.lang) })}
        {filesRemain
          ? t("動画の一部が、まだ消えていません。下のボタンでもう一度消してください。")
          : t("動画は消去済みです。その他の情報は、終了から1年後に自動で消えます。")}
      </p>
      <EndedActions playerId={player.id} filesRemain={filesRemain} />
    </section>
  );
}
