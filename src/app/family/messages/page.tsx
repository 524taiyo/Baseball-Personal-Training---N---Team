import { getT } from "@/lib/i18n/server";
import { redirect } from "next/navigation";
import { FamilyFrame } from "@/components/family/family-frame";
import { EmptyCard } from "@/components/ui";
import { listContacts } from "@/lib/messages";
import { listMessageThreads } from "@/lib/queries";

/** 「連絡」のタブ。未読のあるコーチ、なければ最初のコーチとの連絡を開く */
export default async function FamilyContactsPage({ searchParams }: PageProps<"/family/messages">) {
  const t = await getT();
  return (
    <FamilyFrame path="/family/messages" requested={(await searchParams).player}>
      {async (player) => {
        const [first] = listContacts(player.coaches, await listMessageThreads(player.id));
        if (first) redirect(`/family/messages/${first.id}?player=${player.id}`);
        return <EmptyCard title={t("連絡できるコーチがいません")} />;
      }}
    </FamilyFrame>
  );
}
