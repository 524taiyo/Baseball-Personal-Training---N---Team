import { notFound } from "next/navigation";
import { PlayerBoard } from "@/components/coach/player-board";
import { Thread } from "@/components/message/thread";
import { getT } from "@/lib/i18n/server";
import { getCoachPlayer } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function CoachMessagesPage({
  params,
  searchParams,
}: PageProps<"/coach/players/[playerId]/messages">) {
  const t = await getT();
  const viewer = await requireRole("coach");
  const player = await getCoachPlayer(viewer.id, (await params).playerId);
  if (!player) notFound();
  const closed = player.ended_at
    ? t("指導が終了したため、連絡は送れません。")
    : player.consents.length === 0
      ? t("保護者が登録して同意すると、連絡を送れます。")
      : undefined;
  return (
    <div className="space-y-6">
      <PlayerBoard player={player} current="/messages" />
      <Thread
        playerId={player.id}
        coachId={viewer.id}
        side="coach"
        to={t("{name}さんの保護者・選手", { name: player.name })}
        closed={closed}
        all={(await searchParams).all === "1"}
        allHref={`/coach/players/${player.id}/messages?all=1`}
      />
    </div>
  );
}
