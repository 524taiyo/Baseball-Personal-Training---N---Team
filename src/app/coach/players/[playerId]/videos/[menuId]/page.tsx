import Link from "next/link";
import { notFound } from "next/navigation";
import { Board } from "@/components/board";
import { Submissions } from "@/components/video/submissions";
import { canTakeOver } from "@/lib/coaches";
import { getT } from "@/lib/i18n/server";
import { getCoachPlayer, listDrillSubmissions, listUnreviewed } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function CoachDrillVideosPage({
  params,
}: PageProps<"/coach/players/[playerId]/videos/[menuId]">) {
  const t = await getT();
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
      <Board
        title={submissions[0]!.menu?.name ?? t("動画")}
        back={{ href: `/coach/players/${player.id}/videos`, label: player.name }}
      />
      <Submissions
        submissions={submissions}
        side="coach"
        canReply={({ feedback, feedback_by }) =>
          feedback === null || canTakeOver(feedback_by, viewer.id, player.coaches)
        }
      />
      {next && (
        <Link
          href={`/coach/players/${next.player.id}/videos/${next.menu_id}`}
          className="btn-secondary w-full"
        >
          {t("次の未確認の動画を見る")}
        </Link>
      )}
    </div>
  );
}
