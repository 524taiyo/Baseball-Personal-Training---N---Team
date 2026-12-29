import { notFound } from "next/navigation";
import { Board } from "@/components/board";
import { Thread } from "@/components/message/thread";
import { listContacts } from "@/lib/messages";
import { listGuardianPlayers, listMessageThreads } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function FamilyMessagesPage({
  params,
  searchParams,
}: PageProps<"/family/messages/[coachId]">) {
  const viewer = await requireRole("guardian");
  const [{ coachId }, { player: requested, all }] = await Promise.all([params, searchParams]);
  const player = (await listGuardianPlayers(viewer.id)).find(({ id }) => id === requested);
  if (!player || player.consents.length === 0) notFound();
  const contact = listContacts(player.coaches, await listMessageThreads(player.id)).find(
    ({ id }) => id === coachId,
  );
  if (!contact) notFound();
  const closed = player.ended_at
    ? "指導が終了したため、連絡は送れません。"
    : contact.former
      ? "担当が変わったため、このコーチには送れません。"
      : undefined;
  return (
    <div className="space-y-6">
      <Board
        title={`${contact.name}さんとの連絡`}
        sub={`${player.name}さんについて`}
        back={{ href: `/family?player=${player.id}`, label: "いまの練習" }}
      />
      <Thread
        playerId={player.id}
        coachId={contact.id}
        side="family"
        to={`${contact.name}さん`}
        closed={closed}
        all={all === "1"}
        allHref={`/family/messages/${contact.id}?player=${player.id}&all=1`}
      />
    </div>
  );
}
