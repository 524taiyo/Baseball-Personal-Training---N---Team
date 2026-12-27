import { notFound } from "next/navigation";
import { Board } from "@/components/board";
import { Submissions } from "@/components/video/submissions";
import { getPlayer, listDrillSubmissions } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function AdminDrillVideosPage({
  params,
}: PageProps<"/admin/players/[playerId]/videos/[menuId]">) {
  await requireRole("admin");
  const { playerId, menuId } = await params;
  const player = await getPlayer(playerId);
  if (!player) notFound();
  const submissions = await listDrillSubmissions(player.id, menuId);
  if (submissions.length === 0) notFound();
  return (
    <div className="space-y-6">
      <Board
        title={submissions[0]!.menu?.name ?? "動画"}
        back={{ href: `/admin/players/${player.id}`, label: player.name }}
      />
      <Submissions submissions={submissions} side="admin" />
    </div>
  );
}
