"use client";

import { deleteTag, saveTag } from "@/actions/menus";
import { ConfirmButton } from "@/components/confirm-button";
import { FieldError, inputClass } from "@/components/ui";
import { useFormAction } from "@/components/use-form-action";

export function TagForm({ tag }: { tag?: { id: string; name: string } }) {
  const { state, pending, onSubmit, failed } = useFormAction(
    saveTag.bind(null, tag?.id ?? null),
    {},
  );
  const id = `tag-${tag?.id ?? "new"}`;
  return (
    // 追加できたら key を変えて入力欄を空にする
    <form key={tag ? undefined : state.savedAt} onSubmit={onSubmit} noValidate>
      <label htmlFor={id} className="font-bold">
        {tag ? "新しい名前" : "タグを追加"}
      </label>
      <div className="flex items-end gap-2">
        <input
          id={id}
          name="name"
          autoComplete="off"
          defaultValue={tag?.name}
          aria-invalid={Boolean(state.error)}
          aria-describedby={state.error ? `${id}-error` : undefined}
          className={inputClass}
        />
        <button type="submit" className="btn-primary shrink-0" disabled={pending}>
          {tag ? "変更する" : "追加する"}
        </button>
      </div>
      <FieldError id={`${id}-error`} message={failed ?? state.error} />
      {state.savedAt && !state.error && !failed && (
        <p role="status" className="mt-2 font-bold text-brand-dark">
          保存しました。
        </p>
      )}
    </form>
  );
}

export function TagRow({
  tag,
}: {
  tag: { id: string; name: string; menuCount: number; issueCount: number };
}) {
  const usage = `メニュー${tag.menuCount}件・課題${tag.issueCount}件`;
  return (
    <li className="card">
      <details>
        <summary className="flex min-h-11 cursor-pointer flex-wrap items-center">
          <span className="font-bold">{tag.name}</span>
          <span className="ml-auto pl-4 text-sm text-slate-600">{usage}</span>
        </summary>
        <div className="mt-3 space-y-4">
          <TagForm tag={tag} />
          <ConfirmButton
            label="このタグを削除する"
            title={`「${tag.name}」を削除しますか？`}
            body={
              tag.menuCount + tag.issueCount > 0
                ? `${usage}から、このタグが外れます。メニューと課題は残ります。元に戻すことはできません。`
                : "どこにも使われていないタグです。元に戻すことはできません。"
            }
            confirmLabel="削除する"
            keepLabel="残す"
            onConfirm={() => deleteTag(tag.id)}
          />
        </div>
      </details>
    </li>
  );
}
