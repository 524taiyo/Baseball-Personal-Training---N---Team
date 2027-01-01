import { notFound } from "next/navigation";
import { Board } from "@/components/board";
import { Thread } from "@/components/message/thread";
import { getT } from "@/lib/i18n/server";
import { getPlayer, listMessageThreads } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function AdminMessagesPage({
  params,
  searchParams,
}: PageProps<"/admin/players/[playerId]/messages/[coachId]">) {
  const t = await getT();
  await requireRole("admin");
  const { playerId, coachId } = await params;
  const player = await getPlayer(playerId);
  if (!player) notFound();
  const thread = (await listMessageThreads(player.id)).find(({ coach_id }) => coach_id === coachId);
  if (!thread) notFound();
  return (
    <div className="space-y-6">
      <Board
        title={t("{name}さんとの連絡", { name: thread.coach_name })}
        sub={t("見るだけの画面です。開いても既読にはなりません。")}
        back={{ href: `/admin/players/${player.id}`, label: player.name }}
      />
      <Thread
        playerId={player.id}
        coachId={coachId}
        side="admin"
        to=""
        all={(await searchParams).all === "1"}
        allHref={`/admin/players/${player.id}/messages/${coachId}?all=1`}
      />
    </div>
  );
}
