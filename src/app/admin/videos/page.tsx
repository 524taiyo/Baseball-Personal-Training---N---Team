import Link from "next/link";
import { Board } from "@/components/board";
import { EmptyCard } from "@/components/ui";
import { videoSourceLabels } from "@/lib/menu-form";
import { listVideos } from "@/lib/queries";
import { providerLabels } from "@/lib/video";
import { requireRole } from "@/lib/viewer";

export default async function VideosPage() {
  await requireRole("admin");
  const videos = await listVideos();
  return (
    <div className="space-y-6">
      <Board title="動画" />
      <Link href="/admin/videos/new" className="btn-primary w-full">
        動画を登録する
      </Link>
      {videos.length === 0 && (
        <EmptyCard title="動画はまだありません">
          YouTube・Instagram・XのURLを登録すると、1本の動画から複数のドリルを作れます。
        </EmptyCard>
      )}
      {videos.length > 0 && (
        <ul className="list-card">
          {videos.map((video) => (
            <li key={video.id}>
              <Link
                href={`/admin/videos/${video.id}`}
                className="block px-4 py-3 hover:bg-slate-50"
              >
                <span className="block font-bold">{video.title}</span>
                <span className="text-sm text-slate-700">
                  {providerLabels[video.provider]}・{videoSourceLabels[video.source]}・ドリル
                  {video.menus.length}件
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
