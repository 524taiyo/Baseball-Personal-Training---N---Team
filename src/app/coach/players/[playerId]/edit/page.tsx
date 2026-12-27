import { notFound } from "next/navigation";
import { renamePlayer, updatePlayer } from "@/actions/players";
import { BackLink } from "@/components/back-link";
import { NameForm } from "@/components/player/name-form";
import { PlayerForm } from "@/components/player/player-form";
import { getCoachPlayer } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function EditPlayerPage({
  params,
}: PageProps<"/coach/players/[playerId]/edit">) {
  const viewer = await requireRole("coach");
  const player = await getCoachPlayer(viewer.id, (await params).playerId);
  if (!player) notFound();
  const href = `/coach/players/${player.id}`;
  return (
    <div className="space-y-6">
      <div>
        <BackLink href={href}>{player.name}</BackLink>
        <h1 className="text-2xl font-bold">プロフィールの編集</h1>
      </div>
      {player.consents.length > 0 ? (
        <PlayerForm
          action={updatePlayer.bind(null, player.id, "coach")}
          initial={player}
          submitLabel="変更を保存する"
          cancelHref={href}
        />
      ) : (
        <NameForm
          action={renamePlayer.bind(null, player.id)}
          initial={player.name}
          submitLabel="変更を保存する"
          cancelHref={href}
        />
      )}
    </div>
  );
}
