import { Board } from "@/components/board";
import { TagForm, TagRow } from "@/components/menu/tag-row";
import { EmptyCard } from "@/components/ui";
import { canEdit, type Side } from "@/lib/library";
import { listTagsWithUsage } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

/** 管理者とコーチで共通の、タグの画面。直せる範囲はDBのRLSも同じ条件で強制する */
export async function TagsPage({ side }: { side: Side }) {
  const viewer = await requireRole(side);
  const tags = await listTagsWithUsage();
  const editable = tags.filter((tag) => canEdit(side, viewer.id, tag));
  const others = tags.filter((tag) => !editable.includes(tag));
  return (
    <div className="space-y-6">
      <Board title="タグ" sub="メニューと選手の課題に付けて、合う練習を探すための言葉です。" />
      <div className="card">
        <TagForm />
      </div>
      {tags.length === 0 && <EmptyCard title="タグはまだありません" />}
      {editable.length > 0 && (
        <section
          aria-label={side === "coach" ? "自分が追加したタグ" : undefined}
          className="space-y-3"
        >
          {side === "coach" && (
            <h2 className="text-lg font-bold">自分が追加したタグ（{editable.length}件）</h2>
          )}
          <ul className="space-y-3">
            {editable.map((tag) => (
              <TagRow key={tag.id} tag={tag} side={side} />
            ))}
          </ul>
        </section>
      )}
      {others.length > 0 && (
        <section aria-label="ほかの人が追加したタグ" className="space-y-3">
          <h2 className="text-lg font-bold">ほかの人が追加したタグ（{others.length}件）</h2>
          <p className="text-slate-700">
            メニューや課題に付けられます。名前を直せるのは、追加した人と管理者だけです。
          </p>
          <ul className="list-card">
            {others.map(({ id, name }) => (
              <li key={id} className="px-4 py-3 font-bold">
                {name}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
