import { Board } from "@/components/board";
import { TagForm, TagRow } from "@/components/menu/tag-row";
import { EmptyCard } from "@/components/ui";
import { getT } from "@/lib/i18n/server";
import { canEdit, type Side } from "@/lib/library";
import { listTagsWithUsage } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

/** 管理者とコーチで共通の、タグの画面。直せる範囲はDBのRLSも同じ条件で強制する */
export async function TagsPage({ side }: { side: Side }) {
  const t = await getT();
  const viewer = await requireRole(side);
  const tags = await listTagsWithUsage();
  const editable = tags.filter((tag) => canEdit(side, viewer.id, tag));
  const others = tags.filter((tag) => !editable.includes(tag));
  return (
    <div className="space-y-6">
      <Board
        title={t("タグ")}
        sub={t("メニューと選手の課題に付けて、合う練習を探すための言葉です。")}
      />
      <div className="card">
        <TagForm />
      </div>
      {tags.length === 0 && <EmptyCard title={t("タグはまだありません")} />}
      {editable.length > 0 && (
        <section
          aria-label={side === "coach" ? t("自分が追加したタグ") : undefined}
          className="space-y-3"
        >
          {side === "coach" && (
            <h2 className="text-lg font-bold">
              {t("自分が追加したタグ（{count}件）", { count: editable.length })}
            </h2>
          )}
          <ul className="space-y-3">
            {editable.map((tag) => (
              <TagRow key={tag.id} tag={tag} side={side} />
            ))}
          </ul>
        </section>
      )}
      {others.length > 0 && (
        <section aria-label={t("ほかの人が追加したタグ")} className="space-y-3">
          <h2 className="text-lg font-bold">
            {t("ほかの人が追加したタグ（{count}件）", { count: others.length })}
          </h2>
          <p className="text-slate-700">
            {t("メニューや課題に付けられます。名前を直せるのは、追加した人と管理者だけです。")}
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
