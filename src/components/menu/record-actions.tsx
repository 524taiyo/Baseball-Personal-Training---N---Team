"use client";

import { useRouter } from "next/navigation";
import { deleteVideo, setMenuArchived } from "@/actions/menus";
import { ConfirmButton } from "@/components/confirm-button";
import type { Side } from "@/lib/library";

export function ArchiveButton({ menu }: { menu: { id: string; name: string; archived: boolean } }) {
  return menu.archived ? (
    <ConfirmButton
      label="また使えるようにする"
      title={`「${menu.name}」をまた使いますか？`}
      body="コーチが新しい配信で選べるようになります。"
      confirmLabel="使えるようにする"
      keepLabel="そのままにする"
      onConfirm={() => setMenuArchived(menu.id, false)}
    />
  ) : (
    <ConfirmButton
      label="このメニューを使わない"
      title={`「${menu.name}」を使わないメニューにしますか？`}
      body="新しい配信では選べなくなります。配信済みの分は引き続き表示され、あとで元に戻せます。"
      confirmLabel="使わない"
      keepLabel="そのままにする"
      onConfirm={() => setMenuArchived(menu.id, true)}
    />
  );
}

export function DeleteVideoButton({
  video,
  side,
}: {
  video: { id: string; title: string };
  side: Side;
}) {
  const router = useRouter();
  return (
    <ConfirmButton
      label="この動画を削除する"
      title={`「${video.title}」を削除しますか？`}
      body="アプリの登録だけを消します。元の動画は消えません。"
      confirmLabel="削除する"
      keepLabel="残す"
      onConfirm={async () => {
        const ok = await deleteVideo(video.id);
        if (ok) router.replace(`/${side}/videos`);
        return ok;
      }}
    />
  );
}
