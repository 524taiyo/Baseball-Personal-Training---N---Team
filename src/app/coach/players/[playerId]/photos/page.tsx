import { notFound } from "next/navigation";
import { PlayerBoard } from "@/components/coach/player-board";
import { PhotoBoard } from "@/components/photo/photo-board";
import { PhotoUpload } from "@/components/photo/photo-upload";
import { EmptyCard } from "@/components/ui";
import { todayInTokyo } from "@/lib/assignments";
import { canTakeOver } from "@/lib/coaches";
import { getCoachPlayer, getPhotoConsent, listPhotoSessions } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function CoachPhotosPage({
  params,
  searchParams,
}: PageProps<"/coach/players/[playerId]/photos">) {
  const viewer = await requireRole("coach");
  const player = await getCoachPlayer(viewer.id, (await params).playerId);
  if (!player) notFound();
  const [consent, sessions, { left, right }] = await Promise.all([
    getPhotoConsent(player.id),
    listPhotoSessions(player.id),
    searchParams,
  ]);
  return (
    <div className="space-y-6">
      <PlayerBoard player={player} current="/photos" />
      {!player.ended_at &&
        player.consents.length > 0 &&
        (consent ? (
          <PhotoUpload playerId={player.id} today={todayInTokyo()} />
        ) : (
          <EmptyCard title="保護者の同意がまだありません">
            保護者が「写真」の画面で同意すると、写真を登録できます。
          </EmptyCard>
        ))}
      <PhotoBoard
        sessions={sessions}
        playerId={player.id}
        canEvaluate={({ evaluation, evaluated_by }) =>
          evaluation === null || canTakeOver(evaluated_by, viewer.id, player.coaches)
        }
        left={left}
        right={right}
      />
    </div>
  );
}
