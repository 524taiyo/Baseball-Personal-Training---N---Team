import Link from "next/link";
import { notFound } from "next/navigation";
import { saveMenu } from "@/actions/menus";
import { Board } from "@/components/board";
import { LibraryList, LibraryRows } from "@/components/menu/library-list";
import { MenuForm } from "@/components/menu/menu-form";
import { ArchiveButton } from "@/components/menu/record-actions";
import { SegmentPlayer } from "@/components/menu/segment-player";
import { EmptyCard, Notice } from "@/components/ui";
import { canEdit, type Side } from "@/lib/library";
import type { LibraryItem } from "@/lib/library-filter";
import { areaNames } from "@/lib/menu-areas";
import { getMenu, listMenus, listTags, listVideos, type MenuSummary } from "@/lib/queries";
import { menuSegment, timeLabel } from "@/lib/video";
import { requireRole } from "@/lib/viewer";

// 管理者とコーチで共通の、メニューの画面。直せる範囲はDBのRLSも同じ条件で強制する

export async function MenuListPage({ side, saved }: { side: Side; saved: boolean }) {
  const viewer = await requireRole(side);
  const [menus, tags] = await Promise.all([listMenus(), listTags()]);
  const toItem = (menu: MenuSummary): LibraryItem => {
    const segment = menuSegment(menu);
    const names = tags
      .filter(({ id }) => menu.tags.some((tag) => tag.tag_id === id))
      .map(({ name }) => name);
    return {
      id: menu.id,
      href: `/${side}/menus/${menu.id}`,
      name: menu.name,
      areas: menu.areas,
      lines: [
        names.length > 0 ? `タグ：${names.join("、")}` : "タグなし",
        segment ? `動画：${timeLabel(segment.time) ?? "全体"}（${menu.video!.title}）` : "動画なし",
        menu.name_en ? `英語：${menu.name_en}` : "英語なし",
      ],
      words: names,
      mine: menu.created_by === viewer.id,
      tagIds: menu.tags.map(({ tag_id }) => tag_id),
    };
  };
  const active = menus.filter((menu) => !menu.archived_at).map(toItem);
  const archived = menus
    .filter((menu) => menu.archived_at && canEdit(side, viewer.id, menu))
    .map(toItem);
  const byOwner = side === "coach";

  return (
    <div className="space-y-6">
      <Board title="練習メニュー" />
      <Link href={`/${side}/menus/new`} className="btn-primary w-full">
        メニューを登録する
      </Link>
      {saved && <Notice>メニューを保存しました。</Notice>}
      {active.length === 0 ? (
        <EmptyCard title="使えるメニューがありません">
          「メニューを登録する」から登録すると、コーチが選べるようになります。
        </EmptyCard>
      ) : (
        <LibraryList kind="メニュー" items={active} tags={tags} byOwner={byOwner} />
      )}
      {archived.length > 0 && (
        <details className="space-y-3">
          <summary className="flex min-h-11 cursor-pointer items-center font-bold">
            使わないメニュー（{archived.length}件）
          </summary>
          <LibraryRows items={archived} label="使わないメニューの一覧" showMine={byOwner} />
        </details>
      )}
    </div>
  );
}

export async function NewMenuPage({
  side,
  videoId,
}: {
  side: Side;
  videoId: string | string[] | undefined;
}) {
  await requireRole(side);
  const [tags, videos] = await Promise.all([listTags(), listVideos()]);
  // 動画の画面から来たときは、続けて次のドリルを登録できるよう動画の画面へ戻す
  const video = videos.find(({ id }) => id === videoId);
  const back = video ? (`/${side}/videos/${video.id}` as const) : (`/${side}/menus` as const);
  return (
    <div className="space-y-6">
      <Board
        title="メニューの登録"
        back={{ href: back, label: video ? video.title : "練習メニュー" }}
        sub={
          side === "coach"
            ? "ほかのコーチも使えます。配信できるのは、選手ごとに担当する分野だけです。"
            : undefined
        }
      />
      <MenuForm
        action={saveMenu.bind(null, null, back)}
        initialVideoId={video?.id}
        tags={tags}
        videos={videos}
        submitLabel="メニューを登録する"
        cancelHref={back}
      />
    </div>
  );
}

export async function MenuPage({ side, menuId }: { side: Side; menuId: string }) {
  const viewer = await requireRole(side);
  const [menu, tags, videos] = await Promise.all([getMenu(menuId), listTags(), listVideos()]);
  if (!menu) notFound();
  const list = `/${side}/menus` as const;
  const back = { href: list, label: "練習メニュー" };
  const archived = menu.archived_at !== null;
  const archivedNote = archived && (
    <p className="card font-bold">いまは使わないメニューです。新しい配信では選べません。</p>
  );
  if (!canEdit(side, viewer.id, menu)) {
    const segment = menuSegment(menu);
    return (
      <div className="space-y-6">
        <Board title={menu.name} back={back} sub={areaNames(menu.areas)} />
        {archivedNote}
        <p className="text-slate-700">直せるのは、追加した人と管理者だけです。</p>
        {segment && <SegmentPlayer segment={segment} title={menu.name} />}
        <section className="card">
          <h2 className="font-bold">目的</h2>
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
        {menu.name_en && (
          <section className="card" lang="en">
            <h2 className="font-bold">{menu.name_en}</h2>
            <p className="mt-2">{menu.purpose_en}</p>
            <ol className="mt-2 list-decimal space-y-2 pl-6">
              {menu.instructions_en?.map((step, index) => (
                <li key={index}>{step}</li>
              ))}
            </ol>
          </section>
        )}
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <Board
        title="メニューの編集"
        back={back}
        sub="変更は、配信済みの選手の画面にも反映されます。"
      />
      {archivedNote}
      <MenuForm
        action={saveMenu.bind(null, menu.id, list)}
        initial={menu}
        tags={tags}
        videos={videos}
        submitLabel="変更を保存する"
        cancelHref={list}
      />
      <div className="border-t border-slate-200 pt-6">
        <ArchiveButton menu={{ id: menu.id, name: menu.name, archived }} />
      </div>
    </div>
  );
}
