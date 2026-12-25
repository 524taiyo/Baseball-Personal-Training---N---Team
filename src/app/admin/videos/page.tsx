import Link from "next/link";
import { EmptyCard } from "@/components/ui";
import { videoSourceLabels } from "@/lib/menu-form";
import { listVideos } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function VideosPage() {
  await requireRole("admin");
  const videos = await listVideos();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">動画</h1>
        <Link href="/admin/videos/new" className="btn-primary">
          動画を登録する
        </Link>
      </div>
      {videos.length === 0 && (
        <EmptyCard title="動画はまだありません">
          YouTubeのURLを登録すると、1本の動画から複数のドリルを作れます。
        </EmptyCard>
      )}
      <ul className="space-y-3">
        {videos.map((video) => (
          <li key={video.id}>
            <Link href={`/admin/videos/${video.id}`} className="card block hover:border-brand">
              <span className="block font-bold">{video.title}</span>
              <span className="text-sm text-slate-700">
                {videoSourceLabels[video.source]}・ドリル{video.menus.length}件
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
