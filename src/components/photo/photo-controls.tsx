"use client";

import {
  deletePhotos,
  endCoaching,
  giveConsent,
  removePlayerFiles,
  resumeCoaching,
  saveEvaluation,
  withdrawConsent,
} from "@/actions/photos";
import { ConfirmButton } from "@/components/confirm-button";
import { FieldError, textareaClass } from "@/components/ui";
import { useFormAction } from "@/components/use-form-action";
import { useState, useTransition } from "react";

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
        {pending ? "保存中…" : label}
      </button>
      {failed && (
        <p role="alert" className="mt-2 font-bold text-red-700">
          完了できませんでした。もう一度お試しください。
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

export function ConsentForm({ playerId, playerName }: { playerId: string; playerName: string }) {
  return (
    <AgreeForm
      statement={`${playerName}さんの保護者として説明を読み、写真の登録に同意します`}
      action={() => giveConsent(playerId)}
    />
  );
}

export function WithdrawButton({ playerId }: { playerId: string }) {
  return (
    <ConfirmButton
      label="同意を取り消す"
      title="同意を取り消しますか？"
      body="登録した写真がすべて消えます。元に戻すことはできません。コーチの評価の文章は残ります。"
      confirmLabel="取り消して写真を消す"
      keepLabel="やめる"
      onConfirm={() => withdrawConsent(playerId)}
    />
  );
}

export function DeletePhotosButton({
  sessionId,
  date,
  hasEvaluation,
}: {
  sessionId: string;
  date: string;
  hasEvaluation: boolean;
}) {
  return (
    <ConfirmButton
      label="この日の写真を消す"
      title={`${date}の写真を消しますか？`}
      body={`元に戻すことはできません。${hasEvaluation ? "評価の文章は残ります。" : ""}`}
      confirmLabel="消す"
      keepLabel="残す"
      onConfirm={() => deletePhotos(sessionId)}
    />
  );
}

export function EvaluationForm({
  sessionId,
  date,
  evaluation,
}: {
  sessionId: string;
  date: string;
  evaluation: string | null;
}) {
  const { state, pending, onSubmit, failed } = useFormAction(
    saveEvaluation.bind(null, sessionId),
    {},
  );
  const id = `evaluation-${sessionId}`;
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-2">
      <label htmlFor={id} className="font-bold">
        {date}の評価
      </label>
      <textarea
        id={id}
        name="evaluation"
        rows={3}
        defaultValue={evaluation ?? ""}
        aria-invalid={Boolean(state.error)}
        aria-describedby={state.error ? `${id}-error` : undefined}
        className={textareaClass}
      />
      <FieldError id={`${id}-error`} message={failed ?? state.error} />
      <button
        type="submit"
        className={evaluation ? "btn-secondary" : "btn-primary"}
        disabled={pending}
      >
        {pending ? "保存中…" : evaluation ? "評価を直す" : "評価を保存する"}
      </button>
      {state.savedAt && !state.error && !failed && (
        <p role="status" className="font-bold text-brand-dark">
          評価を保存しました。
        </p>
      )}
    </form>
  );
}

export function EndCoachingButton({
  playerId,
  playerName,
}: {
  playerId: string;
  playerName: string;
}) {
  return (
    <ConfirmButton
      label="指導を終了する"
      title={`${playerName}さんの指導を終了しますか？`}
      body="写真と動画はすぐに消え、元に戻せません。プロフィール・配信・返信・評価は1年後に自動で消えます。1年以内なら指導を再開できます。"
      confirmLabel="終了して写真と動画を消す"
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
      label="写真と動画をもう一度消す"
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
