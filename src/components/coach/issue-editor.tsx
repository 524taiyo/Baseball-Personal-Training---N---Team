"use client";

import Link from "next/link";
import { deleteIssue, saveIssue } from "@/actions/players";
import { TagChips, type Tag } from "@/components/choices";
import { ConfirmButton } from "@/components/confirm-button";
import { useT } from "@/components/lang-provider";
import { FieldError, inputClass } from "@/components/ui";
import { useFormAction } from "@/components/use-form-action";
import { joinWords } from "@/lib/i18n/translate";
import { categoryLabels } from "@/lib/player-form";
import type { PlayerDetail } from "@/lib/queries";

type Issue = PlayerDetail["issues"][number];

export function IssueEditor({
  playerId,
  issues,
  tags,
}: {
  playerId: string;
  issues: Issue[];
  tags: Tag[];
}) {
  const t = useT();
  return (
    <div className="card space-y-4">
      <p className="text-sm text-slate-600">
        {t("保護者と選手にも表示されます（タグはコーチと管理者だけに表示）。")}
      </p>
      {issues.length > 0 && (
        <ul className="divide-y divide-slate-200">
          {issues.map((issue) => {
            const names = tags.filter(({ id }) => issue.tags.some((tag) => tag.tag_id === id));
            return (
              <li key={issue.id} className="space-y-2 py-3">
                <p>
                  <span className="block text-sm text-slate-600">
                    {t(categoryLabels[issue.category])}
                  </span>
                  {issue.description}
                </p>
                {names.length > 0 && (
                  <>
                    <p className="text-sm text-slate-700">
                      {t("タグ：{list}", {
                        list: joinWords(
                          names.map(({ name }) => name),
                          t,
                        ),
                      })}
                    </p>
                    <Link
                      href={`/coach/players/${playerId}/assign?issue=${issue.id}`}
                      className="btn-secondary"
                    >
                      {t("この課題に合うメニューを探す")}
                    </Link>
                  </>
                )}
                <details>
                  <summary className="flex min-h-11 cursor-pointer items-center font-bold text-brand">
                    {t("編集・タグ付け")}
                  </summary>
                  <div className="space-y-4 pt-2">
                    <IssueForm playerId={playerId} issue={issue} tags={tags} />
                    <ConfirmButton
                      label="この課題を削除する"
                      title="この課題を削除しますか？"
                      body={t("「{description}」を削除します。元に戻すことはできません。", {
                        description: issue.description,
                      })}
                      confirmLabel="削除する"
                      keepLabel="残す"
                      onConfirm={() => deleteIssue(playerId, issue.id)}
                    />
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      )}
      <details>
        <summary className="flex min-h-11 cursor-pointer items-center font-bold text-brand">
          {t("新しい課題を書く")}
        </summary>
        <div className="pt-2">
          <IssueForm playerId={playerId} tags={tags} />
        </div>
      </details>
    </div>
  );
}

function IssueForm({ playerId, issue, tags }: { playerId: string; issue?: Issue; tags: Tag[] }) {
  const t = useT();
  const { state, pending, onSubmit, failed } = useFormAction(
    saveIssue.bind(null, playerId, issue?.id ?? null),
    {},
  );
  const id = `issue-${issue?.id ?? "new"}`;
  return (
    // 追加できたら key を変えて入力欄を空にする
    <form
      key={issue ? undefined : state.savedAt}
      onSubmit={onSubmit}
      noValidate
      className="space-y-3"
    >
      <fieldset>
        <legend className="font-bold">{issue ? t("課題を編集") : t("課題を追加")}</legend>
        <div className="mt-2 flex gap-4">
          {Object.entries(categoryLabels).map(([value, label], index) => (
            <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2">
              <input
                type="radio"
                name="category"
                value={value}
                defaultChecked={issue ? issue.category === value : index === 0}
                className="size-5 accent-brand"
              />
              {t(label)}
            </label>
          ))}
        </div>
        <label htmlFor={id} className="text-sm font-bold">
          {t("課題の内容")}
        </label>
        <input
          id={id}
          name="description"
          placeholder={t("例：上半身が早く開く")}
          defaultValue={issue?.description}
          aria-invalid={Boolean(state.error)}
          aria-describedby={state.error ? `${id}-error` : undefined}
          className={inputClass}
        />
        <FieldError id={`${id}-error`} message={failed ?? state.error} />
      </fieldset>
      <TagChips
        legend={t("タグ（任意）")}
        tags={tags}
        defaultIds={issue?.tags.map((tag) => tag.tag_id)}
      />
      <button type="submit" className="btn-secondary" disabled={pending}>
        {pending ? t("保存中…") : issue ? t("課題を保存する") : t("課題を追加する")}
      </button>
      {issue && state.savedAt && !state.error && !failed && (
        <p role="status" className="font-bold text-brand-dark">
          {t("保存しました。")}
        </p>
      )}
    </form>
  );
}
