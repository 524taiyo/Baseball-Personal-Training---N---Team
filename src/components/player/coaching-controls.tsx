"use client";

import { endCoaching, removePlayerFiles, resumeCoaching } from "@/actions/coaching";
import { ConfirmButton } from "@/components/confirm-button";
import { useState, useTransition } from "react";
import { useT } from "@/components/lang-provider";

/** 押すとすぐに実行する。失敗したらその場に表示する */
function ActionButton({
  label,
  className,
  disabled = false,
  action,
}: {
  label: string;
  className: string;
  disabled?: boolean;
  action: () => Promise<boolean>;
}) {
  const t = useT();
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  return (
    <div>
      <button
        type="button"
        className={className}
        disabled={disabled || pending}
        onClick={() => startTransition(async () => setFailed(!(await action().catch(() => false))))}
      >
        {t(pending ? "保存中…" : label)}
      </button>
      {failed && (
        <p role="alert" className="mt-2 font-bold text-red-700">
          {t("完了できませんでした。もう一度お試しください。")}
        </p>
      )}
    </div>
  );
}

/** 説明を読んだことを確かめてから同意する */
export function AgreeForm({
  statement,
  action,
}: {
  statement: string;
  action: () => Promise<boolean>;
}) {
  const [agreed, setAgreed] = useState(false);
  return (
    <div className="space-y-4">
      <label className="flex min-h-11 items-center gap-3 font-bold">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(event) => setAgreed(event.target.checked)}
          className="size-6 shrink-0 accent-brand"
        />
        {statement}
      </label>
      <ActionButton
        label="同意する"
        className="btn-primary w-full"
        disabled={!agreed}
        action={action}
      />
    </div>
  );
}

export function EndCoachingButton({
  playerId,
  playerName,
}: {
  playerId: string;
  playerName: string;
}) {
  const t = useT();
  return (
    <ConfirmButton
      label="指導を終了する"
      title={t("{name}さんの指導を終了しますか？", { name: playerName })}
      body="動画はすぐに消え、元に戻せません。プロフィール・配信・返信などは1年後に自動で消えます。1年以内なら指導を再開できます。"
      confirmLabel="終了して動画を消す"
      keepLabel="続ける"
      onConfirm={async () => {
        const ended = await endCoaching(playerId);
        // 終了の結果は画面の一番上に出る
        if (ended) window.scrollTo(0, 0);
        return ended;
      }}
    />
  );
}

export function EndedActions({
  playerId,
  filesRemain,
}: {
  playerId: string;
  filesRemain: boolean;
}) {
  return filesRemain ? (
    <ActionButton
      label="動画をもう一度消す"
      className="btn-danger"
      action={() => removePlayerFiles(playerId)}
    />
  ) : (
    <ActionButton
      label="指導を再開する"
      className="btn-secondary"
      action={() => resumeCoaching(playerId)}
    />
  );
}
