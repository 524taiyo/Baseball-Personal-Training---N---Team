import Link from "next/link";
import { notFound } from "next/navigation";
import { FamilyFrame } from "@/components/family/family-frame";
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
  const contacts = listContacts(player.coaches, await listMessageThreads(player.id));
  const contact = contacts.find(({ id }) => id === coachId);
  if (!contact) notFound();
  const closed = player.ended_at
    ? "指導が終了したため、連絡は送れません。"
    : contact.former
      ? "担当が変わったため、このコーチには送れません。"
      : undefined;
  return (
    <FamilyFrame path="/family/messages" requested={player.id}>
      {async () => (
        <>
          {contacts.length > 1 && (
            <nav aria-label="コーチの切り替え" className="flex flex-wrap gap-2">
              {contacts.map(({ id, name, unread }) => (
                <Link
                  key={id}
                  href={`/family/messages/${id}?player=${player.id}`}
                  aria-current={id === contact.id ? "page" : undefined}
                  className={`flex min-h-11 items-center gap-2 rounded-lg border px-4 font-bold ${
                    id === contact.id
                      ? "border-brand bg-brand-soft text-brand-dark"
                      : "border-slate-400 bg-white hover:bg-slate-50"
                  }`}
                >
                  {name}
                  {unread > 0 && id !== contact.id && (
                    <span className="text-sm text-alert">未読{unread}</span>
                  )}
                </Link>
              ))}
            </nav>
          )}
          <h2 className="text-lg font-bold">{contact.name}さんとの連絡</h2>
          <Thread
            playerId={player.id}
            coachId={contact.id}
            side="family"
            to={`${contact.name}さん`}
            closed={closed}
            all={all === "1"}
            allHref={`/family/messages/${contact.id}?player=${player.id}&all=1`}
          />
        </>
      )}
    </FamilyFrame>
  );
}
