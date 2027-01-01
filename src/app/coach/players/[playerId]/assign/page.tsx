import { notFound } from "next/navigation";
import { Board } from "@/components/board";
import { AssignForm } from "@/components/coach/assign-form";
import { AssignmentSummary } from "@/components/player/assignment-summary";
import { groupAssignments, previousDraft, todayInTokyo } from "@/lib/assignments";
import { getT } from "@/lib/i18n/server";
import { joinWords } from "@/lib/i18n/translate";
import { localizeMenu } from "@/lib/menu-english";
import { getCoachPlayer, listActiveMenus, listAssignments, listTags } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function AssignPage({
  params,
  searchParams,
}: PageProps<"/coach/players/[playerId]/assign">) {
  const t = await getT();
  const viewer = await requireRole("coach");
  const player = await getCoachPlayer(viewer.id, (await params).playerId);
  if (!player || player.ended_at || player.consents.length === 0) notFound();
  const [menus, tags, assignments, { issue: issueId }] = await Promise.all([
    listActiveMenus(),
    listTags(),
    listAssignments(player.id),
    searchParams,
  ]);
  const issue = player.issues.find(({ id }) => id === issueId);
  const today = todayInTokyo();
  const areas = player.coaches.find(({ profile }) => profile?.id === viewer.id)!.areas;
  const { active, upcoming } = groupAssignments(
    assignments.filter(({ coach_id }) => coach_id !== viewer.id),
    today,
  );
  const others = [...active, ...upcoming];
  return (
    <div className="space-y-6">
      <Board
        title={t("練習メニューの作成")}
        back={{ href: `/coach/players/${player.id}`, label: player.name }}
        sub={
          player.issues.length > 0
            ? t("課題：{list}", {
                list: joinWords(
                  player.issues.map((issue) => issue.description),
                  t,
                ),
              })
            : undefined
        }
      />
      {others.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold">{t("ほかのコーチの配信")}</h2>
          <p className="text-sm text-slate-700">
            {t("練習が多くなりすぎないか、確かめてください。")}
          </p>
          {others.map((assignment) => (
            <article key={assignment.id} className="card space-y-3">
              <AssignmentSummary assignment={assignment} today={today} />
            </article>
          ))}
        </section>
      )}
      <AssignForm
        playerId={player.id}
        playerName={player.name}
        // 担当の分野に合うメニューだけを出す。DBも同じ条件で配信を止める
        menus={menus
          .filter((menu) => menu.areas.some((area) => areas.includes(area)))
          .map((menu) => localizeMenu(menu, t.lang))}
        areas={areas}
        tags={tags}
        issues={player.issues.map(({ description }) => description)}
        initialTagIds={issue?.tags.map((tag) => tag.tag_id) ?? []}
        today={today}
        previous={previousDraft(assignments, viewer.id, today)}
      />
    </div>
  );
}
