"use client";

import { deleteTag, saveTag } from "@/actions/menus";
import { ConfirmButton } from "@/components/confirm-button";
import { useT } from "@/components/lang-provider";
import { FieldError, inputClass } from "@/components/ui";
import { useFormAction } from "@/components/use-form-action";
import type { Side } from "@/lib/library";

export function TagForm({ tag }: { tag?: { id: string; name: string } }) {
  const t = useT();
  const { state, pending, onSubmit, failed } = useFormAction(
    saveTag.bind(null, tag?.id ?? null),
    {},
  );
  const id = `tag-${tag?.id ?? "new"}`;
  return (
    // 追加できたら key を変えて入力欄を空にする
    <form key={tag ? undefined : state.savedAt} onSubmit={onSubmit} noValidate>
      <label htmlFor={id} className="font-bold">
        {tag ? t("新しい名前") : t("タグを追加")}
      </label>
      <p id={`${id}-hint`} className="text-sm text-slate-600">
        {t("AI検索のとき、タグの名前は外部のAIに送られます。選手の名前は入れないでください。")}
      </p>
      <div className="flex items-end gap-2">
        <input
          id={id}
          name="name"
          autoComplete="off"
          defaultValue={tag?.name}
          aria-invalid={Boolean(state.error)}
          aria-describedby={`${id}-hint ${id}-error`}
          className={inputClass}
        />
        <button type="submit" className="btn-primary shrink-0" disabled={pending}>
          {tag ? t("変更する") : t("追加する")}
        </button>
      </div>
      <FieldError id={`${id}-error`} message={failed ?? state.error} />
      {state.savedAt && !state.error && !failed && (
        <p role="status" className="mt-2 font-bold text-brand-dark">
          {t("保存しました。")}
        </p>
      )}
    </form>
  );
}

export function TagRow({
  tag,
  side,
}: {
  tag: { id: string; name: string; menuCount: number; issueCount: number };
  side: Side;
}) {
  const t = useT();
  // コーチに見える課題は、担当選手の分だけ
  const usage = t(
    side === "coach"
      ? "メニュー{menus}件・担当選手の課題{issues}件"
      : "メニュー{menus}件・課題{issues}件",
    { menus: tag.menuCount, issues: tag.issueCount },
  );
  return (
    <li className="card">
      <details>
        <summary className="flex min-h-11 cursor-pointer flex-wrap items-center">
          <span className="font-bold">{tag.name}</span>
          <span className="ml-auto pl-4 text-sm text-slate-600">{usage}</span>
        </summary>
        <div className="mt-3 space-y-4">
          <TagForm tag={tag} />
          {side === "coach" ? (
            <p className="text-sm text-slate-700">
              {t(
                "名前を変えると、付けてあるメニューと課題すべてに反映されます。削除は管理者に頼んでください。",
              )}
            </p>
          ) : (
            <ConfirmButton
              label="このタグを削除する"
              title={t("「{name}」を削除しますか？", { name: tag.name })}
              body={
                tag.menuCount + tag.issueCount > 0
                  ? t(
                      "{usage}から、このタグが外れます。メニューと課題は残ります。元に戻すことはできません。",
                      { usage },
                    )
                  : t("どこにも使われていないタグです。元に戻すことはできません。")
              }
              confirmLabel="削除する"
              keepLabel="残す"
              onConfirm={() => deleteTag(tag.id)}
            />
          )}
        </div>
      </details>
    </li>
  );
}
