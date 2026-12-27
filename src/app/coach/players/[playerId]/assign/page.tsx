import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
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
      <div>
        <BackLink href={`/coach/players/${player.id}`}>{player.name}</BackLink>
        <h1 className="text-2xl font-bold">練習メニューの作成</h1>
        {player.issues.length > 0 && (
          <p className="mt-1 text-slate-700">
            課題：{player.issues.map((issue) => issue.description).join("、")}
          </p>
        )}
      </div>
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
