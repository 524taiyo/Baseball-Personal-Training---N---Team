import { notFound } from "next/navigation";
import { PlayerBoard } from "@/components/coach/player-board";
import { DrillLinks } from "@/components/video/submissions";
import { getT } from "@/lib/i18n/server";
import { getCoachPlayer, listSubmissions } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function CoachVideosPage({
  params,
}: PageProps<"/coach/players/[playerId]/videos">) {
  const t = await getT();
  const viewer = await requireRole("coach");
  const player = await getCoachPlayer(viewer.id, (await params).playerId);
  if (!player) notFound();
  return (
    <div className="space-y-6">
      <PlayerBoard player={player} current="/videos" />
      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("提出された動画")}</h2>
        <DrillLinks
          submissions={await listSubmissions(player.id)}
          side="coach"
          href={(menuId) => `/coach/players/${player.id}/videos/${menuId}`}
        />
      </section>
    </div>
  );
}
