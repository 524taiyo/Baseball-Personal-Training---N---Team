import { BackLink } from "@/components/back-link";
import { SegmentPlayer } from "@/components/menu/segment-player";
import { EmptyCard } from "@/components/ui";
import { statusOf, todayInTokyo } from "@/lib/assignments";
import { categoryLabels } from "@/lib/player-form";
import { getFamilyItem } from "@/lib/queries";
import { menuSegment } from "@/lib/video";
import { requireRole } from "@/lib/viewer";

export default async function MenuPage({ params }: PageProps<"/family/menus/[itemId]">) {
  const viewer = await requireRole("guardian");
  const item = await getFamilyItem(viewer.id, (await params).itemId);
  const status = item && statusOf(item.assignment, todayInTokyo());

  if (!item?.menu || status === "upcoming") {
    return (
      <div className="space-y-4">
        <BackLink href="/family">いまの練習</BackLink>
        <EmptyCard title="このメニューは、いま表示できません">
          まだ始まっていないか、コーチが配信を取り消した可能性があります。
        </EmptyCard>
      </div>
    );
  }
  const { menu, assignment } = item;
  const segment = menuSegment(menu);
  const ended = status === "ended";
  return (
    <article className="space-y-6">
      <div>
        <BackLink href={`/family${ended ? "/history" : ""}?player=${assignment.player_id}`}>
          {ended ? "これまで" : "いまの練習"}
        </BackLink>
        <p className="text-sm text-slate-600">{categoryLabels[menu.category]}</p>
        <h1 className="text-2xl font-bold">{menu.name}</h1>
      </div>
      {segment && <SegmentPlayer segment={segment} title={menu.name} />}
      <section className="card">
        <h2 className="font-bold">何のための練習？</h2>
        <p className="mt-2">{menu.purpose}</p>
      </section>
      <section className="card">
        <h2 className="font-bold">やり方</h2>
        <ol className="mt-2 list-decimal space-y-2 pl-6">
          {menu.instructions.map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ol>
      </section>
      {assignment.comment && (
        <section className="card">
          <h2 className="font-bold">コーチから</h2>
          <p className="mt-2 whitespace-pre-wrap">{assignment.comment}</p>
        </section>
      )}
    </article>
  );
}
