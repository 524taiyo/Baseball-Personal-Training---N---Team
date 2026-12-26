import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { Submissions } from "@/components/video/submissions";
import { getCoachPlayer, listDrillSubmissions, listUnreviewed } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function CoachDrillVideosPage({
  params,
}: PageProps<"/coach/players/[playerId]/videos/[menuId]">) {
  const viewer = await requireRole("coach");
  const { playerId, menuId } = await params;
  const player = await getCoachPlayer(viewer.id, playerId);
  if (!player) notFound();
  const [submissions, waiting] = await Promise.all([
    listDrillSubmissions(player.id, menuId),
    listUnreviewed(viewer.id),
  ]);
  if (submissions.length === 0) notFound();
  const next = waiting.find((item) => item.player.id !== player.id || item.menu_id !== menuId);
  return (
    <div className="space-y-6">
      <div>
        <BackLink href={`/coach/players/${player.id}`}>{player.name}</BackLink>
        <h1 className="text-2xl font-bold">{submissions[0]!.menu?.name}</h1>
      </div>
      <Submissions submissions={submissions} side="coach" />
      {next && (
        <Link
          href={`/coach/players/${next.player.id}/videos/${next.menu_id}`}
          className="btn-secondary w-full"
        >
          次の未確認の動画を見る
        </Link>
      )}
    </div>
  );
}
