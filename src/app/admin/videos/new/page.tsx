import { saveVideo } from "@/actions/menus";
import { VideoForm } from "@/components/admin/video-form";
import { Board } from "@/components/board";
import { requireRole } from "@/lib/viewer";

export default async function NewVideoPage() {
  await requireRole("admin");
  return (
    <div className="space-y-6">
      <Board title="動画の登録" back={{ href: "/admin/videos", label: "動画" }} />
      <VideoForm action={saveVideo.bind(null, null)} submitLabel="動画を登録する" />
    </div>
  );
}
