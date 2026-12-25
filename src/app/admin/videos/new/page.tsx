import { saveVideo } from "@/actions/menus";
import { VideoForm } from "@/components/admin/video-form";
import { BackLink } from "@/components/back-link";
import { requireRole } from "@/lib/viewer";

export default async function NewVideoPage() {
  await requireRole("admin");
  return (
    <div className="space-y-6">
      <div>
        <BackLink href="/admin/videos">動画</BackLink>
        <h1 className="text-2xl font-bold">動画の登録</h1>
      </div>
      <VideoForm action={saveVideo.bind(null, null)} submitLabel="動画を登録する" />
    </div>
  );
}
