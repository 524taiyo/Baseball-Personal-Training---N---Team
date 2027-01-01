"use client";

import { useRouter } from "next/navigation";
import { cancelAssignment } from "@/actions/assignments";
import { ConfirmButton } from "@/components/confirm-button";
import { useT } from "@/components/lang-provider";

export function CancelButton({
  playerId,
  assignmentId,
  period,
}: {
  playerId: string;
  assignmentId: string;
  period: string;
}) {
  const t = useT();
  const router = useRouter();
  return (
    <ConfirmButton
      label="配信を取り消す"
      title="この配信を取り消しますか？"
      body={t("{period}のメニューが、保護者・選手の画面から消えます。元に戻すことはできません。", {
        period,
      })}
      confirmLabel="取り消す"
      keepLabel="配信を続ける"
      onConfirm={async () => {
        const ok = await cancelAssignment(playerId, assignmentId);
        if (ok) router.replace(`/coach/players/${playerId}?canceled=1`, { scroll: false });
        return ok;
      }}
    />
  );
}
