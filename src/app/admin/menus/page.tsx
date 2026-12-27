import Link from "next/link";
import { Board } from "@/components/board";
import { EmptyCard, Notice } from "@/components/ui";
import { areaNames } from "@/lib/menu-areas";
import { listMenus, listTags, type MenuSummary } from "@/lib/queries";
import { menuSegment, timeLabel } from "@/lib/video";
import { requireRole } from "@/lib/viewer";

export default async function MenusPage({ searchParams }: PageProps<"/admin/menus">) {
  await requireRole("admin");
  const [menus, tags, { saved }] = await Promise.all([listMenus(), listTags(), searchParams]);
  const active = menus.filter((menu) => !menu.archived_at);
  const archived = menus.filter((menu) => menu.archived_at);

  const list = (items: MenuSummary[]) => (
    <ul className="list-card">
      {items.map((menu) => {
        const segment = menuSegment(menu);
        const names = tags.filter(({ id }) => menu.tags.some((tag) => tag.tag_id === id));
        return (
          <li key={menu.id}>
            <Link href={`/admin/menus/${menu.id}`} className="block px-4 py-3 hover:bg-slate-50">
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
      <Link href="/admin/menus/new" className="btn-primary w-full">
        メニューを登録する
      </Link>
      {saved === "1" && <Notice>メニューを保存しました。</Notice>}
      {active.length === 0 && (
        <EmptyCard title="使えるメニューがありません">
          「メニューを登録する」から登録すると、コーチが選べるようになります。
        </EmptyCard>
      )}
      {active.length > 0 && list(active)}
      {archived.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold">使わないメニュー（{archived.length}件）</h2>
          {list(archived)}
        </section>
      )}
    </div>
  );
}
