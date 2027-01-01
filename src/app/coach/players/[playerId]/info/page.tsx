import Link from "next/link";
import { notFound } from "next/navigation";
import { Guardians } from "@/components/coach/guardians";
import { EndedCard, PlayerBoard } from "@/components/coach/player-board";
import { EndCoachingButton } from "@/components/player/coaching-controls";
import { PlayerProfile } from "@/components/player/player-profile";
import { getT } from "@/lib/i18n/server";
import { getCoachPlayer } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function CoachPlayerInfoPage({
  params,
}: PageProps<"/coach/players/[playerId]/info">) {
  const t = await getT();
  const viewer = await requireRole("coach");
  const player = await getCoachPlayer(viewer.id, (await params).playerId);
  if (!player) notFound();
  return (
    <div className="space-y-6">
      <PlayerBoard player={player} current="/info" />
      <EndedCard player={player} />
      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("プロフィール")}</h2>
        <PlayerProfile player={player} />
        <Link href={`/coach/players/${player.id}/edit`} className="btn-secondary w-full">
          {player.consents.length === 0 ? t("名前を直す") : t("プロフィールを編集する")}
        </Link>
      </section>
      <Guardians player={player} />
      {!player.ended_at && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold">{t("指導の終了")}</h2>
          {player.coaches.length > 1 ? (
            <p className="card">
              {t(
                "ほかにも担当コーチがいるため、指導を終了できません。自分だけ担当を外れるときは、管理者に伝えてください。",
              )}
            </p>
          ) : (
            <EndCoachingButton playerId={player.id} playerName={player.name} />
          )}
        </section>
      )}
    </div>
  );
}
