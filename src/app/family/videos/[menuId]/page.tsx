import { getT } from "@/lib/i18n/server";
import { notFound, redirect } from "next/navigation";
import { Board } from "@/components/board";
import { Submissions } from "@/components/video/submissions";
import { listDrillSubmissions, listGuardianPlayers } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function FamilyDrillVideosPage({
  params,
  searchParams,
}: PageProps<"/family/videos/[menuId]">) {
  const t = await getT();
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
        title={submissions[0]?.menu?.name ?? t("動画")}
        back={{
          href: `/family/videos?player=${player.id}`,
          label: t("{name}さんの動画", { name: player.name }),
        }}
      />
      <Submissions submissions={submissions} side="family" />
    </div>
  );
}
