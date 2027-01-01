import { getT } from "@/lib/i18n/server";
import { Board } from "@/components/board";
import { SegmentPlayer } from "@/components/menu/segment-player";
import { CoachName } from "@/components/player/assignment-summary";
import { SubmitVideo } from "@/components/video/submit-video";
import { Submissions } from "@/components/video/submissions";
import { EmptyCard } from "@/components/ui";
import { statusOf, todayInTokyo } from "@/lib/assignments";
import { areaNames } from "@/lib/menu-areas";
import { getFamilyItem, listDrillSubmissions } from "@/lib/queries";
import { formatDateTime } from "@/lib/submissions";
import { menuSegment } from "@/lib/video";
import { requireRole } from "@/lib/viewer";

export default async function MenuPage({ params }: PageProps<"/family/menus/[itemId]">) {
  const t = await getT();
  const viewer = await requireRole("guardian");
  const item = await getFamilyItem(viewer.id, (await params).itemId);
  const status = item && statusOf(item.assignment, todayInTokyo());

  if (!item?.menu || status === "upcoming") {
    return (
      <div className="space-y-6">
        <Board title={t("練習メニュー")} back={{ href: "/family", label: t("練習") }} />
        <EmptyCard title={t("このメニューは、いま表示できません")}>
          {t("まだ始まっていないか、コーチが配信を取り消した可能性があります。")}
        </EmptyCard>
      </div>
    );
  }
  const { menu, assignment } = item;
  const segment = menuSegment(menu);
  const submissions = await listDrillSubmissions(assignment.player_id, item.menu_id);
  // すでに2本あるときは、次に送ると前回の動画が消える
  const replaced = submissions.filter(({ storage_path }) => storage_path)[1];
  const ended = status === "ended";
  return (
    <article className="space-y-6">
      <Board
        title={menu.name}
        back={{
          href: `/family${ended ? "/history" : ""}?player=${assignment.player_id}`,
          label: t(ended ? "これまで" : "練習"),
        }}
        sub={areaNames(menu.areas, t)}
      />
      {segment && <SegmentPlayer segment={segment} title={menu.name} />}
      <section className="card">
        <h2 className="font-bold">{t("何のための練習？")}</h2>
        <p className="mt-2">{menu.purpose}</p>
      </section>
      <section className="card">
        <h2 className="font-bold">{t("やり方")}</h2>
        <ol className="mt-2 list-decimal space-y-2 pl-6">
          {menu.instructions.map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ol>
      </section>
      {assignment.comment && (
        <section className="card">
          <h2 className="font-bold">{t("コーチから")}</h2>
          <CoachName profile={assignment.coach} />
          <p className="mt-2 whitespace-pre-wrap">{assignment.comment}</p>
        </section>
      )}
      {status === "active" && !assignment.player.ended_at && (
        <SubmitVideo
          itemId={item.id}
          replaces={replaced && formatDateTime(replaced.created_at, t.lang)}
        />
      )}
      {(status === "active" || submissions.length > 0) && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold">{t("送った動画とコーチの返信")}</h2>
          <Submissions submissions={submissions} side="family" />
        </section>
      )}
    </article>
  );
}
