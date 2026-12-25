import { notFound } from "next/navigation";
import { updatePlayer } from "@/actions/players";
import { BackLink } from "@/components/back-link";
import { PlayerForm } from "@/components/player/player-form";
import { getCoachPlayer } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function EditPlayerPage({ params }: PageProps<"/coach/players/[playerId]/edit">) {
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
      <PlayerForm
        action={updatePlayer.bind(null, player.id, "coach")}
        initial={player}
        submitLabel="変更を保存する"
        cancelHref={href}
      />
    </div>
  );
}
