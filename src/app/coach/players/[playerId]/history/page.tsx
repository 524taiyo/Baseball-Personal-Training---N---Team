import { notFound } from "next/navigation";
import { Board } from "@/components/coach/board";
import { AssignmentHistory } from "@/components/player/assignment-summary";
import { todayInTokyo } from "@/lib/assignments";
import { getCoachPlayer, listAssignments } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function CoachHistoryPage({
  params,
}: PageProps<"/coach/players/[playerId]/history">) {
  const viewer = await requireRole("coach");
  const player = await getCoachPlayer(viewer.id, (await params).playerId);
  if (!player) notFound();
  return (
    <div className="space-y-6">
      <Board
        title="過去の配信"
        back={{ href: `/coach/players/${player.id}`, label: player.name }}
      />
      <AssignmentHistory assignments={await listAssignments(player.id)} today={todayInTokyo()} />
    </div>
  );
}
