"use client";

import { useRouter } from "next/navigation";
import { deletePlayer, givePlayerConsent } from "@/actions/players";
import { ConfirmButton } from "@/components/confirm-button";
import { useT } from "@/components/lang-provider";
import { AgreeForm } from "@/components/player/coaching-controls";

export function PlayerConsentForm({
  playerId,
  playerName,
}: {
  playerId: string;
  playerName: string;
}) {
  const t = useT();
  return (
    <AgreeForm
      statement={t("{name}さんの保護者として説明を読み、情報の登録と利用に同意します", {
        name: playerName,
      })}
      action={() => givePlayerConsent(playerId)}
    />
  );
}

export function DeletePlayerButton({
  playerId,
  playerName,
}: {
  playerId: string;
  playerName: string;
}) {
  const t = useT();
  const router = useRouter();
  return (
    <ConfirmButton
      label="この選手の情報をすべて消す"
      title={t("{name}さんの情報をすべて消しますか？", { name: playerName })}
      body="動画・プロフィール・課題・配信・返信・記録がすぐに消えます。ほかに選手のいない保護者のアカウントも消えます。元に戻すことはできません。"
      confirmLabel="すべて消す"
      keepLabel="やめる"
      onConfirm={async () => {
        const deleted = await deletePlayer(playerId);
        if (deleted) router.replace("/admin?deleted=1");
        return deleted;
      }}
    />
  );
}
