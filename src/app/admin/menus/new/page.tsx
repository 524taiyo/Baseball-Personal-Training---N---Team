import { saveMenu } from "@/actions/menus";
import { MenuForm } from "@/components/admin/menu-form";
import { BackLink } from "@/components/back-link";
import { listTags, listVideos } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function NewMenuPage({ searchParams }: PageProps<"/admin/menus/new">) {
  await requireRole("admin");
  const [tags, videos, { video: requested }] = await Promise.all([
    listTags(),
    listVideos(),
    searchParams,
  ]);
  // 動画の画面から来たときは、続けて次のドリルを登録できるよう動画の画面へ戻す
  const video = videos.find(({ id }) => id === requested);
  const back = video ? `/admin/videos/${video.id}` : "/admin/menus";
  return (
    <div className="space-y-6">
      <div>
        <BackLink href={back}>{video ? video.title : "練習メニュー"}</BackLink>
        <h1 className="text-2xl font-bold">メニューの登録</h1>
      </div>
      <MenuForm
        action={saveMenu.bind(null, null, back)}
        initialVideoId={video?.id}
        tags={tags}
        videos={videos}
        submitLabel="メニューを登録する"
        cancelHref={back}
      />
    </div>
  );
}
