import Link from "next/link";
import { EndedActions } from "@/components/photo/photo-controls";
import { batsLabels, throwsLabels } from "@/lib/player-form";
import { playerFilesRemain, type PlayerDetail } from "@/lib/queries";
import { formatDateTime } from "@/lib/submissions";
import { Board } from "./board";

const tabs = [
  { path: "", label: "練習" },
  { path: "/videos", label: "動画" },
  { path: "/photos", label: "写真" },
  { path: "/info", label: "情報" },
] as const;

/** 選手1人の画面に共通の見出しとタブ */
export function PlayerBoard({
  player,
  current,
}: {
  player: PlayerDetail;
  current: (typeof tabs)[number]["path"];
}) {
  const { current_speed_kmh: speed, target_speed_kmh: target } = player;
  return (
    <Board
      title={player.name}
      back={{ href: "/coach", label: "担当選手" }}
      sub={
        player.positions
          ? `${player.positions.join("、")}・${throwsLabels[player.throws!]}${batsLabels[player.bats!]}`
          : "プロフィール未入力"
      }
    >
      {speed !== null && target !== null && (
        <>
          <dl className="mt-3 flex items-end justify-between">
            <div className="flex flex-row-reverse items-end gap-2">
              <dt className="pb-1 text-xs text-board-sub">現在の球速</dt>
              <dd className="digits text-[3.25rem]">
                {speed}
                <span className="ml-1 text-lg">km/h</span>
              </dd>
            </div>
            <div className="flex items-end gap-2 text-accent">
              <dt className="pb-1 text-xs">目標</dt>
              <dd className="digits text-[2rem]">{target}</dd>
            </div>
          </dl>
          <div aria-hidden="true" className="mt-2 h-2 overflow-hidden bg-white/20">
            <div
              className="speed-bar h-full bg-accent"
              style={{ width: `${Math.min(100, (speed / target) * 100)}%` }}
            />
          </div>
        </>
      )}
      <nav aria-label="選手の画面の切り替え" className="-mx-4 mt-3 grid grid-cols-4">
        {tabs.map(({ path, label }) => (
          <Link
            key={path}
            href={`/coach/players/${player.id}${path}`}
            aria-current={path === current ? "page" : undefined}
            className={`flex min-h-12 items-center justify-center border-b-4 font-bold ${
              path === current
                ? "border-accent text-white"
                : "border-transparent text-board-sub hover:bg-white/10"
            }`}
          >
            {label}
          </Link>
        ))}
      </nav>
    </Board>
  );
}

/** 指導を終了した選手に出す説明と操作 */
export async function EndedCard({ player }: { player: PlayerDetail }) {
  if (!player.ended_at) return null;
  const filesRemain = await playerFilesRemain(player.id);
  return (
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
  );
}
