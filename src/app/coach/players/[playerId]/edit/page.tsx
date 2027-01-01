import { notFound } from "next/navigation";
import { renamePlayer, updatePlayer } from "@/actions/players";
import { Board } from "@/components/board";
import { NameForm } from "@/components/player/name-form";
import { PlayerForm } from "@/components/player/player-form";
import { getT } from "@/lib/i18n/server";
import { getCoachPlayer } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function EditPlayerPage({
  params,
}: PageProps<"/coach/players/[playerId]/edit">) {
  const t = await getT();
  const viewer = await requireRole("coach");
  const player = await getCoachPlayer(viewer.id, (await params).playerId);
  if (!player) notFound();
  const href = `/coach/players/${player.id}/info`;
  return (
    <div className="space-y-6">
      <Board title={t("プロフィールの編集")} back={{ href: href, label: player.name }} />
      {player.consents.length > 0 ? (
        <PlayerForm
          action={updatePlayer.bind(null, player.id, "coach")}
          initial={player}
          submitLabel={t("変更を保存する")}
          cancelHref={href}
        />
      ) : (
        <NameForm
          action={renamePlayer.bind(null, player.id)}
          initial={player.name}
          submitLabel={t("変更を保存する")}
          cancelHref={href}
        />
      )}
    </div>
  );
}
