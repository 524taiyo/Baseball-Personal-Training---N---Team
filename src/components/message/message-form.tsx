"use client";

import { sendMessage } from "@/actions/messages";
import { FieldError, textareaClass } from "@/components/ui";
import { useFormAction } from "@/components/use-form-action";

export function MessageForm({
  playerId,
  coachId,
  to,
}: {
  playerId: string;
  coachId: string;
  to: string;
}) {
  const { state, pending, onSubmit, failed } = useFormAction(
    sendMessage.bind(null, playerId, coachId),
    {},
  );
  const error = failed ?? state.error;
  return (
    <form onSubmit={onSubmit} noValidate className="card">
      <label htmlFor="message-body" className="font-bold">
        {to}への連絡
      </label>
      <textarea
        // 送れたら、欄を空にする
        key={state.savedAt}
        id="message-body"
        name="body"
        rows={3}
        aria-invalid={Boolean(state.error)}
        aria-describedby={error ? "message-error" : undefined}
        className={textareaClass}
      />
      <FieldError id="message-error" message={error} />
      <button type="submit" className="btn-primary mt-3 w-full" disabled={pending}>
        {pending ? "送信中…" : "連絡を送る"}
      </button>
      <p role="status" className="mt-2 font-bold text-brand-dark empty:hidden">
        {state.savedAt && !error && !pending ? "連絡を送りました。" : ""}
      </p>
    </form>
  );
}
