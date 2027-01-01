import { getT } from "@/lib/i18n/server";
import { notFound, redirect } from "next/navigation";
import { updatePlayer } from "@/actions/players";
import { Board } from "@/components/board";
import { PlayerForm } from "@/components/player/player-form";
import { getPlayer, listGuardianPlayers } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function FamilyEditPage({ searchParams }: PageProps<"/family/profile/edit">) {
  const t = await getT();
  const viewer = await requireRole("guardian");
  const { player: requested } = await searchParams;
  const child = (await listGuardianPlayers(viewer.id)).find(({ id }) => id === requested);
  const player = child && (await getPlayer(child.id));
  if (!player) notFound();
  if (player.consents.length === 0) redirect(`/family?player=${player.id}`);
  const href = `/family/profile?player=${player.id}`;
  return (
    <div className="space-y-6">
      <Board
        title={t("{name}さんの編集", { name: player.name })}
        back={{ href: href, label: t("情報") }}
      />
      <PlayerForm
        action={updatePlayer.bind(null, player.id, "family")}
        initial={player}
        submitLabel={t("変更を保存する")}
        cancelHref={href}
      />
    </div>
  );
}
