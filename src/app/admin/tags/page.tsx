import { TagForm, TagRow } from "@/components/admin/tag-row";
import { EmptyCard } from "@/components/ui";
import { listTagsWithUsage } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function TagsPage() {
  await requireRole("admin");
  const tags = await listTagsWithUsage();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">タグ</h1>
        <p className="mt-1 text-slate-700">メニューと選手の課題に付けて、合う練習を探すための言葉です。</p>
      </div>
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
