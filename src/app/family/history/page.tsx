import { FamilyFrame } from "@/components/family/family-frame";
import { AssignmentHistory } from "@/components/player/assignment-summary";
import { todayInTokyo } from "@/lib/assignments";
import { listFamilyAssignments } from "@/lib/queries";

export default async function FamilyHistoryPage({ searchParams }: PageProps<"/family/history">) {
  return (
    <FamilyFrame path="/family/history" requested={(await searchParams).player}>
      {async (player) => (
        <AssignmentHistory
          assignments={await listFamilyAssignments(player.id)}
          today={todayInTokyo()}
          itemHref={(itemId) => `/family/menus/${itemId}`}
        />
      )}
    </FamilyFrame>
  );
}
