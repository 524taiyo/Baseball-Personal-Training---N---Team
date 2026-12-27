import { notFound, redirect } from "next/navigation";
import { Board } from "@/components/board";
import { Submissions } from "@/components/video/submissions";
import { listDrillSubmissions, listGuardianPlayers } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function FamilyDrillVideosPage({
  params,
  searchParams,
}: PageProps<"/family/videos/[menuId]">) {
  const viewer = await requireRole("guardian");
  const [{ menuId }, { player: requested }, children] = await Promise.all([
    params,
    searchParams,
    listGuardianPlayers(viewer.id),
  ]);
  const player = children.find(({ id }) => id === requested);
  if (!player) notFound();
  if (player.consents.length === 0) redirect(`/family?player=${player.id}`);
  const submissions = await listDrillSubmissions(player.id, menuId);
  return (
    <div className="space-y-6">
      <Board
        title={submissions[0]?.menu?.name ?? "動画"}
        back={{ href: `/family/videos?player=${player.id}`, label: `${player.name}さんの動画` }}
      />
      <Submissions submissions={submissions} side="family" />
    </div>
  );
}
