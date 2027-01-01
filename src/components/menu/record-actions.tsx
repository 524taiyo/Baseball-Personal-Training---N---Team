"use client";

import { useRouter } from "next/navigation";
import { deleteVideo, setMenuArchived } from "@/actions/menus";
import { ConfirmButton } from "@/components/confirm-button";
import { useT } from "@/components/lang-provider";
import type { Side } from "@/lib/library";

export function ArchiveButton({ menu }: { menu: { id: string; name: string; archived: boolean } }) {
  const t = useT();
  return menu.archived ? (
    <ConfirmButton
      label="また使えるようにする"
      title={t("「{name}」をまた使いますか？", { name: menu.name })}
      body="コーチが新しい配信で選べるようになります。"
      confirmLabel="使えるようにする"
      keepLabel="そのままにする"
      onConfirm={() => setMenuArchived(menu.id, false)}
    />
  ) : (
    <ConfirmButton
      label="このメニューを使わない"
      title={t("「{name}」を使わないメニューにしますか？", { name: menu.name })}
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
  const t = useT();
  const router = useRouter();
  return (
    <ConfirmButton
      label="この動画を削除する"
      title={t("「{title}」を削除しますか？", { title: video.title })}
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
