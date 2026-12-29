import Link from "next/link";
import { notFound } from "next/navigation";
import { saveMenu } from "@/actions/menus";
import { Board } from "@/components/board";
import { MenuForm } from "@/components/menu/menu-form";
import { ArchiveButton } from "@/components/menu/record-actions";
import { SegmentPlayer } from "@/components/menu/segment-player";
import { EmptyCard, Notice } from "@/components/ui";
import { canEditMenu, type Side } from "@/lib/library";
import { areaNames } from "@/lib/menu-areas";
import { getMenu, listMenus, listTags, listVideos, type MenuSummary } from "@/lib/queries";
import { menuSegment, timeLabel } from "@/lib/video";
import { requireRole } from "@/lib/viewer";

// 管理者とコーチで共通の、メニューの画面。直せる範囲はDBのRLSも同じ条件で強制する

export async function MenuListPage({ side, saved }: { side: Side; saved: boolean }) {
  const viewer = await requireRole(side);
  const [menus, tags] = await Promise.all([listMenus(), listTags()]);
  const active = menus.filter((menu) => !menu.archived_at);
  const editable = (menu: MenuSummary) => canEditMenu(side, viewer.id, menu);
  // コーチには、自分が追加したものを先に見せる
  const groups =
    side === "admin"
      ? [{ title: "", items: active }]
      : [
          { title: "自分が追加したメニュー", items: active.filter(editable) },
          {
            title: "ほかの人が追加したメニュー",
            items: active.filter((menu) => !editable(menu)),
          },
        ];
  const archived = menus.filter((menu) => menu.archived_at && editable(menu));

  const list = (items: MenuSummary[]) => (
    <ul className="list-card">
      {items.map((menu) => {
        const segment = menuSegment(menu);
        const names = tags.filter(({ id }) => menu.tags.some((tag) => tag.tag_id === id));
        return (
          <li key={menu.id}>
            <Link href={`/${side}/menus/${menu.id}`} className="block px-4 py-3 hover:bg-slate-50">
              <span className="block text-sm text-slate-600">{areaNames(menu.areas)}</span>
              <span className="block font-bold">{menu.name}</span>
              <span className="mt-1 block text-sm text-slate-700">
                タグ：{names.map(({ name }) => name).join("、") || "なし"}
              </span>
              <span className="block text-sm text-slate-700">
                動画：
                {segment ? `${menu.video!.title}（${timeLabel(segment.time) ?? "全体"}）` : "なし"}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="space-y-6">
      <Board title="練習メニュー" />
      <Link href={`/${side}/menus/new`} className="btn-primary w-full">
        メニューを登録する
      </Link>
      {saved && <Notice>メニューを保存しました。</Notice>}
      {active.length === 0 && (
        <EmptyCard title="使えるメニューがありません">
          「メニューを登録する」から登録すると、コーチが選べるようになります。
        </EmptyCard>
      )}
      {groups.map(
        ({ title, items }) =>
          items.length > 0 && (
            <section key={title} aria-label={title || undefined} className="space-y-3">
              {title && (
                <h2 className="text-lg font-bold">
                  {title}（{items.length}件）
                </h2>
              )}
              {list(items)}
            </section>
          ),
      )}
      {archived.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold">使わないメニュー（{archived.length}件）</h2>
          {list(archived)}
        </section>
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
  if (!canEditMenu(side, viewer.id, menu)) {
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
