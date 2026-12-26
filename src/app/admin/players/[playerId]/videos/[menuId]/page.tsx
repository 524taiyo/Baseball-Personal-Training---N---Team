import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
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
      <div>
        <BackLink href={`/admin/players/${player.id}`}>{player.name}</BackLink>
        <h1 className="text-2xl font-bold">{submissions[0]!.menu?.name}</h1>
      </div>
      <Submissions submissions={submissions} side="admin" />
    </div>
  );
}
