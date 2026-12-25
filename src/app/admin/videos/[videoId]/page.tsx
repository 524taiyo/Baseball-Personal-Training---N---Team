import Link from "next/link";
import { notFound } from "next/navigation";
import { saveVideo } from "@/actions/menus";
import { DeleteVideoButton } from "@/components/admin/record-actions";
import { VideoForm } from "@/components/admin/video-form";
import { BackLink } from "@/components/back-link";
import { Notice } from "@/components/ui";
import { getVideo } from "@/lib/queries";
import { segmentLabel, watchUrl } from "@/lib/video";
import { requireRole } from "@/lib/viewer";

export default async function VideoPage({
  params,
  searchParams,
}: PageProps<"/admin/videos/[videoId]">) {
  await requireRole("admin");
  const [video, { saved }] = await Promise.all([getVideo((await params).videoId), searchParams]);
  if (!video) notFound();
  return (
    <div className="space-y-8">
      <div>
        <BackLink href="/admin/videos">動画</BackLink>
        <h1 className="text-2xl font-bold">{video.title}</h1>
        <a
          href={watchUrl({ youtubeId: video.youtube_id, start: 0 })}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center font-bold text-brand underline"
        >
          YouTubeで開く
        </a>
      </div>
      {saved === "1" && <Notice>保存しました。続けてドリルを追加できます。</Notice>}

      <section className="space-y-3">
        <h2 className="text-lg font-bold">この動画のドリル（{video.menus.length}件）</h2>
        {video.menus.length > 0 && (
          <ul className="card divide-y divide-slate-200">
            {video.menus.map((menu) => (
              <li key={menu.id}>
                <Link
                  href={`/admin/menus/${menu.id}`}
                  className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 py-2"
                >
                  <span className="font-bold text-brand underline">{menu.name}</span>
                  <span className="text-sm text-slate-700">
                    {segmentLabel({ start: menu.start_seconds!, end: menu.end_seconds! })}
                    {menu.archived_at && "・使わない"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link href={`/admin/menus/new?video=${video.id}`} className="btn-primary w-full">
          この動画からドリルを追加する
        </Link>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">動画の情報</h2>
        {video.menus.length > 0 && (
          <p className="text-slate-700">
            URLを別の動画に変えたときは、各ドリルの時間も確認してください。
          </p>
        )}
        <VideoForm
          action={saveVideo.bind(null, video.id)}
          initial={video}
          submitLabel="動画の情報を保存する"
        />
      </section>

      <div className="border-t border-slate-200 pt-6">
        {video.menus.length > 0 ? (
          <p className="text-slate-700">
            ドリルで使っているため削除できません。各ドリルの動画を変えると、削除できます。
          </p>
        ) : (
          <DeleteVideoButton video={video} />
        )}
      </div>
    </div>
  );
}
