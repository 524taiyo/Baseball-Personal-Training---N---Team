"use client";

import { useEffect } from "react";
import { deleteSubmission, markFeedbackRead, saveFeedback } from "@/actions/submissions";
import { ConfirmButton } from "@/components/confirm-button";
import { useT } from "@/components/lang-provider";
import { FieldError, textareaClass } from "@/components/ui";
import { useFormAction } from "@/components/use-form-action";

export function FeedbackForm({
  id,
  label,
  feedback,
}: {
  id: string;
  label: string;
  feedback: string | null;
}) {
  const t = useT();
  const { state, pending, onSubmit, failed } = useFormAction(saveFeedback.bind(null, id), {});
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-2">
      <label htmlFor={`feedback-${id}`} className="font-bold">
        {t("{label}への返信", { label })}
      </label>
      <textarea
        id={`feedback-${id}`}
        name="feedback"
        rows={3}
        defaultValue={feedback ?? ""}
        aria-invalid={Boolean(state.error)}
        aria-describedby={state.error ? `feedback-${id}-error` : undefined}
        className={textareaClass}
      />
      <FieldError id={`feedback-${id}-error`} message={failed ?? state.error} />
      <button
        type="submit"
        className={feedback ? "btn-secondary" : "btn-primary"}
        disabled={pending}
      >
        {pending ? t("送信中…") : feedback ? t("返信を直して送る") : t("返信を送る")}
      </button>
      {state.savedAt && !state.error && !failed && (
        <p role="status" className="font-bold text-brand-dark">
          {t("返信を送りました。")}
        </p>
      )}
    </form>
  );
}

export function DeleteSubmissionButton({
  id,
  label,
  hasFeedback,
}: {
  id: string;
  label: string;
  hasFeedback: boolean;
}) {
  const t = useT();
  return (
    <ConfirmButton
      label="この動画を消す"
      title={t("{label}の動画を消しますか？", { label })}
      body={
        hasFeedback
          ? t("元に戻すことはできません。コーチの返信は残ります。")
          : t("元に戻すことはできません。")
      }
      confirmLabel="消す"
      keepLabel="残す"
      onConfirm={() => deleteSubmission(id)}
    />
  );
}

/** 返信が画面に出たら既読にする */
export function MarkRead({ ids }: { ids: string[] }) {
  const key = ids.join();
  useEffect(() => {
    if (key) void markFeedbackRead(key.split(","));
  }, [key]);
  return null;
}
