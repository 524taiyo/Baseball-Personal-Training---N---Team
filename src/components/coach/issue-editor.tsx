"use client";

import { addIssue, deleteIssue } from "@/actions/players";
import { ConfirmButton } from "@/components/confirm-button";
import { FieldError, inputClass } from "@/components/ui";
import { useFormAction } from "@/components/use-form-action";
import { categoryLabels } from "@/lib/player-form";
import type { PlayerDetail } from "@/lib/queries";

export function IssueEditor({
  playerId,
  issues,
}: {
  playerId: string;
  issues: PlayerDetail["issues"];
}) {
  const { state, pending, onSubmit } = useFormAction(addIssue.bind(null, playerId), {});
  return (
    <div className="card space-y-4">
      <p className="text-sm text-slate-600">保護者と選手にも表示されます。</p>
      {issues.length > 0 && (
        <ul className="divide-y divide-slate-200">
          {issues.map((issue) => (
            <li key={issue.id} className="flex items-center justify-between gap-3 py-2">
              <span>
                <span className="block text-sm text-slate-600">{categoryLabels[issue.category]}</span>
                {issue.description}
              </span>
              <ConfirmButton
                label="削除"
                className="min-h-11 shrink-0 cursor-pointer rounded-lg px-3 font-bold text-red-700 hover:bg-red-50"
                title="この課題を削除しますか？"
                body={`「${issue.description}」を削除します。元に戻すことはできません。`}
                confirmLabel="削除する"
                keepLabel="残す"
                onConfirm={() => deleteIssue(playerId, issue.id)}
              />
            </li>
          ))}
        </ul>
      )}
      {/* 保存できたら key を変えて入力欄を空にする */}
      <form key={state.savedAt} onSubmit={onSubmit} noValidate className="space-y-3">
        <fieldset>
          <legend className="font-bold">課題を追加</legend>
          <div className="mt-2 flex gap-4">
            {Object.entries(categoryLabels).map(([value, label], index) => (
              <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="category"
                  value={value}
                  defaultChecked={index === 0}
                  className="size-5 accent-brand"
                />
                {label}
              </label>
            ))}
          </div>
          <label htmlFor="description" className="sr-only">
            課題の内容
          </label>
          <input
            id="description"
            name="description"
            placeholder="例：上半身が早く開く"
            aria-invalid={Boolean(state.error)}
            aria-describedby={state.error ? "issue-error" : undefined}
            className={inputClass}
          />
          <FieldError id="issue-error" message={state.error} />
        </fieldset>
        <button type="submit" className="btn-secondary" disabled={pending}>
          {pending ? "保存中…" : "課題を追加する"}
        </button>
      </form>
    </div>
  );
}
