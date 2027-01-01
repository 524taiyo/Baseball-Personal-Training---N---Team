import { getT } from "@/lib/i18n/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FamilyFrame } from "@/components/family/family-frame";
import { IssueList, PlayerProfile } from "@/components/player/player-profile";
import { getPlayer } from "@/lib/queries";

export default async function FamilyProfilePage({ searchParams }: PageProps<"/family/profile">) {
  const t = await getT();
  return (
    <FamilyFrame path="/family/profile" requested={(await searchParams).player}>
      {async ({ id }) => {
        const player = await getPlayer(id);
        if (!player) notFound();
        return (
          <>
            <section className="space-y-3">
              <h2 className="text-lg font-bold">{t("いま取り組む課題")}</h2>
              <IssueList issues={player.issues} />
            </section>
            <section className="space-y-3">
              <h2 className="text-lg font-bold">{t("プロフィール")}</h2>
              <PlayerProfile player={player} />
              <Link href={`/family/profile/edit?player=${id}`} className="btn-secondary">
                {t("プロフィールを編集する")}
              </Link>
            </section>
          </>
        );
      }}
    </FamilyFrame>
  );
}
