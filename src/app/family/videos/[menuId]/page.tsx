import { notFound, redirect } from "next/navigation";
import { BackLink } from "@/components/back-link";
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
      <div>
        <BackLink
          href={`/family/videos?player=${player.id}`}
        >{`${player.name}さんの動画`}</BackLink>
        <h1 className="text-2xl font-bold">{submissions[0]?.menu?.name ?? "動画"}</h1>
      </div>
      <Submissions submissions={submissions} side="family" />
    </div>
  );
}
