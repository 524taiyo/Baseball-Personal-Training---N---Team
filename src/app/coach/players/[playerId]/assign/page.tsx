import { notFound } from "next/navigation";
import { Board } from "@/components/coach/board";
import { AssignForm } from "@/components/coach/assign-form";
import { todayInTokyo } from "@/lib/assignments";
import { getCoachPlayer, listActiveMenus, listTags } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function AssignPage({
  params,
  searchParams,
}: PageProps<"/coach/players/[playerId]/assign">) {
  const viewer = await requireRole("coach");
  const player = await getCoachPlayer(viewer.id, (await params).playerId);
  if (!player || player.ended_at || player.consents.length === 0) notFound();
  const [menus, tags, { issue: issueId }] = await Promise.all([
    listActiveMenus(),
    listTags(),
    searchParams,
  ]);
  const issue = player.issues.find(({ id }) => id === issueId);
  return (
    <div className="space-y-6">
      <Board
        title="練習メニューの作成"
        back={{ href: `/coach/players/${player.id}`, label: player.name }}
        sub={
          player.issues.length > 0
            ? `課題：${player.issues.map((issue) => issue.description).join("、")}`
            : undefined
        }
      />
      <AssignForm
        playerId={player.id}
        playerName={player.name}
        menus={menus}
        tags={tags}
        issues={player.issues.map(({ description }) => description)}
        initialTagIds={issue?.tags.map((tag) => tag.tag_id) ?? []}
        today={todayInTokyo()}
      />
    </div>
  );
}
