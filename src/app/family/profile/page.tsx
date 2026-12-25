import Link from "next/link";
import { notFound } from "next/navigation";
import { FamilyFrame } from "@/components/family/family-frame";
import { IssueList, PlayerProfile } from "@/components/player/player-profile";
import { getPlayer } from "@/lib/queries";

export default async function FamilyProfilePage({ searchParams }: PageProps<"/family/profile">) {
  return (
    <FamilyFrame path="/family/profile" requested={(await searchParams).player}>
      {async ({ id }) => {
        const player = await getPlayer(id);
        if (!player) notFound();
        return (
          <>
            <section className="space-y-3">
              <h2 className="text-lg font-bold">いま取り組む課題</h2>
              <IssueList issues={player.issues} />
            </section>
            <section className="space-y-3">
              <h2 className="text-lg font-bold">プロフィール</h2>
              <PlayerProfile player={player} />
              <Link href={`/family/profile/edit?player=${id}`} className="btn-secondary">
                プロフィールを編集する
              </Link>
            </section>
          </>
        );
      }}
    </FamilyFrame>
  );
}
