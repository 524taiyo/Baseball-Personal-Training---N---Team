import Link from "next/link";
import { notFound } from "next/navigation";
import { saveVideo } from "@/actions/menus";
import { Board } from "@/components/board";
import { LibraryList } from "@/components/menu/library-list";
import { DeleteVideoButton } from "@/components/menu/record-actions";
import { SegmentPlayer } from "@/components/menu/segment-player";
import { VideoForm } from "@/components/menu/video-form";
import { EmptyCard, Notice } from "@/components/ui";
import { canEditVideo, type Side } from "@/lib/library";
import type { LibraryItem } from "@/lib/library-filter";
import { AREAS } from "@/lib/menu-areas";
import { videoSourceLabels } from "@/lib/menu-form";
import { getVideo, listVideos } from "@/lib/queries";
import { menuSegment, providerLabels, timeLabel } from "@/lib/video";
import { requireRole } from "@/lib/viewer";

// 管理者とコーチで共通の、見本の動画の画面。直せる範囲はDBのRLSも同じ条件で強制する

const titles: Record<Side, string> = { admin: "動画", coach: "見本の動画" };

export async function VideoListPage({ side }: { side: Side }) {
  const viewer = await requireRole(side);
  const videos = await listVideos();
  const items = videos.map((video): LibraryItem => {
    const drills = video.menus.map(({ name }) => name);
    return {
      id: video.id,
      href: `/${side}/videos/${video.id}`,
      name: video.title,
      areas: AREAS.filter((area) => video.menus.some((menu) => menu.areas.includes(area))),
      lines: [
        `${providerLabels[video.provider]}・${videoSourceLabels[video.source]}`,
        ...(drills.length > 0 ? [`ドリル${drills.length}件：${drills.join("、")}`] : []),
      ],
      words: drills,
      mine: video.created_by === viewer.id,
      provider: video.provider,
    };
  });
  return (
    <div className="space-y-6">
      <Board title={titles[side]} />
      <Link href={`/${side}/videos/new`} className="btn-primary w-full">
        動画を登録する
      </Link>
      {videos.length === 0 ? (
        <EmptyCard title="動画はまだありません">
          YouTube・Instagram・XのURLを登録すると、1本の動画から複数のドリルを作れます。
        </EmptyCard>
      ) : (
        <LibraryList kind="動画" items={items} byOwner={side === "coach"} />
      )}
    </div>
  );
}

export async function NewVideoPage({ side }: { side: Side }) {
  await requireRole(side);
  return (
    <div className="space-y-6">
      <Board
        title="動画の登録"
        back={{ href: `/${side}/videos`, label: titles[side] }}
        sub={side === "coach" ? "登録した動画は、ほかのコーチも使えます。" : undefined}
      />
      <VideoForm action={saveVideo.bind(null, null, side)} submitLabel="動画を登録する" />
    </div>
  );
}

export async function VideoPage({
  side,
  videoId,
  saved,
}: {
  side: Side;
  videoId: string;
  saved: boolean;
}) {
  const viewer = await requireRole(side);
  const video = await getVideo(videoId);
  if (!video) notFound();
  const own = video.created_by === viewer.id;
  return (
    <div className="space-y-8">
      <Board title={video.title} back={{ href: `/${side}/videos`, label: titles[side] }} />
      {saved && <Notice>保存しました。続けてドリルを追加できます。</Notice>}
      <SegmentPlayer
        key={`${video.provider}-${video.external_id}`}
        segment={{ ...video, time: null }}
        title={video.title}
      />

      <section className="space-y-3">
        <h2 className="text-lg font-bold">この動画のドリル（{video.menus.length}件）</h2>
        {video.menus.length > 0 && (
          <ul className="card divide-y divide-slate-200">
            {video.menus.map((menu) => (
              <li key={menu.id}>
                <Link
                  href={`/${side}/menus/${menu.id}`}
                  className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 py-2"
                >
                  <span className="font-bold text-brand underline">{menu.name}</span>
                  <span className="text-sm text-slate-700">
                    {timeLabel(menuSegment({ ...menu, video })!.time) ?? "全体"}
                    {menu.archived_at && "・使わない"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link href={`/${side}/menus/new?video=${video.id}`} className="btn-primary w-full">
          この動画からドリルを追加する
        </Link>
      </section>

      {canEditVideo(side, viewer.id, video) ? (
        <>
          <section className="space-y-3">
            <h2 className="text-lg font-bold">動画の情報</h2>
            {video.menus.length > 0 && (
              <p className="text-slate-700">
                URLを別の動画に変えたときは、各ドリルの時間も確認してください。
              </p>
            )}
            <VideoForm
              action={saveVideo.bind(null, video.id, side)}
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
              <DeleteVideoButton video={video} side={side} />
            )}
          </div>
        </>
      ) : (
        <p className="text-slate-700">
          {own
            ? "ほかの人のドリルでも使っているため、動画の情報を直せるのは管理者だけです。"
            : "動画の情報を直せるのは、追加した人と管理者だけです。"}
        </p>
      )}
    </div>
  );
}
