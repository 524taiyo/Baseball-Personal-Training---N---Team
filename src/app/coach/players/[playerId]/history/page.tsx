import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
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
      <div>
        <BackLink href={`/coach/players/${player.id}`}>{player.name}</BackLink>
        <h1 className="text-2xl font-bold">過去の配信</h1>
      </div>
      <AssignmentHistory assignments={await listAssignments(player.id)} today={todayInTokyo()} />
    </div>
  );
}
