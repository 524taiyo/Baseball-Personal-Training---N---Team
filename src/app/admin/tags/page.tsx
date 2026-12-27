import { TagForm, TagRow } from "@/components/admin/tag-row";
import { Board } from "@/components/board";
import { EmptyCard } from "@/components/ui";
import { listTagsWithUsage } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function TagsPage() {
  await requireRole("admin");
  const tags = await listTagsWithUsage();
  return (
    <div className="space-y-6">
      <Board title="タグ" sub="メニューと選手の課題に付けて、合う練習を探すための言葉です。" />
      <div className="card">
        <TagForm />
      </div>
      {tags.length === 0 && <EmptyCard title="タグはまだありません" />}
      <ul className="space-y-3">
        {tags.map((tag) => (
          <TagRow key={tag.id} tag={tag} />
        ))}
      </ul>
    </div>
  );
}
