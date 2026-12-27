import { notFound, redirect } from "next/navigation";
import { updatePlayer } from "@/actions/players";
import { BackLink } from "@/components/back-link";
import { PlayerForm } from "@/components/player/player-form";
import { getPlayer, listGuardianPlayers } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function FamilyEditPage({ searchParams }: PageProps<"/family/profile/edit">) {
  const viewer = await requireRole("guardian");
  const { player: requested } = await searchParams;
  const child = (await listGuardianPlayers(viewer.id)).find(({ id }) => id === requested);
  const player = child && (await getPlayer(child.id));
  if (!player) notFound();
  if (player.consents.length === 0) redirect(`/family?player=${player.id}`);
  const href = `/family/profile?player=${player.id}`;
  return (
    <div className="space-y-6">
      <div>
        <BackLink href={href}>プロフィール</BackLink>
        <h1 className="text-2xl font-bold">{player.name}さんの編集</h1>
      </div>
      <PlayerForm
        action={updatePlayer.bind(null, player.id, "family")}
        initial={player}
        submitLabel="変更を保存する"
        cancelHref={href}
      />
    </div>
  );
}
