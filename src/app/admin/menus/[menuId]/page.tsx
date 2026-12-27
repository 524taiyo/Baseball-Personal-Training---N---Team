import { notFound } from "next/navigation";
import { saveMenu } from "@/actions/menus";
import { MenuForm } from "@/components/admin/menu-form";
import { ArchiveButton } from "@/components/admin/record-actions";
import { Board } from "@/components/board";
import { getMenu, listTags, listVideos } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function EditMenuPage({ params }: PageProps<"/admin/menus/[menuId]">) {
  await requireRole("admin");
  const [menu, tags, videos] = await Promise.all([
    getMenu((await params).menuId),
    listTags(),
    listVideos(),
  ]);
  if (!menu) notFound();
  const archived = menu.archived_at !== null;
  return (
    <div className="space-y-6">
      <Board
        title="メニューの編集"
        back={{ href: "/admin/menus", label: "練習メニュー" }}
        sub="変更は、配信済みの選手の画面にも反映されます。"
      />
      {archived && (
        <p className="card font-bold">いまは使わないメニューです。新しい配信では選べません。</p>
      )}
      <MenuForm
        action={saveMenu.bind(null, menu.id, "/admin/menus")}
        initial={menu}
        tags={tags}
        videos={videos}
        submitLabel="変更を保存する"
        cancelHref="/admin/menus"
      />
      <div className="border-t border-slate-200 pt-6">
        <ArchiveButton menu={{ id: menu.id, name: menu.name, archived }} />
      </div>
    </div>
  );
}
