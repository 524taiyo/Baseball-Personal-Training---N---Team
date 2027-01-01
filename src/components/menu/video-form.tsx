"use client";

import { useState } from "react";
import type { VideoState } from "@/actions/menus";
import { TextField } from "@/components/account/fields";
import { optionClass } from "@/components/choices";
import { useT } from "@/components/lang-provider";
import { FieldError } from "@/components/ui";
import { useFormAction } from "@/components/use-form-action";
import { videoSourceLabels } from "@/lib/menu-form";
import type { VideoDetail } from "@/lib/queries";
import { watchUrl } from "@/lib/video";

export function VideoForm({
  action,
  initial,
  submitLabel,
}: {
  action: (state: VideoState, form: FormData) => Promise<VideoState>;
  initial?: VideoDetail;
  submitLabel: string;
}) {
  const t = useT();
  const { state, pending, onSubmit, failed, formRef } = useFormAction(action, {} as VideoState);
  const [source, setSource] = useState<string | undefined>(initial?.source);
  const errors = state.errors ?? {};
  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-6">
      <TextField
        name="url"
        label="動画のURL"
        hint="YouTube・Instagram・Xの「共有」でコピーしたURLを貼り付けます。InstagramとXは、公開中の投稿だけ使えます。"
        type="url"
        autoComplete="off"
        defaultValue={initial && watchUrl({ ...initial, time: null })}
        error={errors.url}
      />
      <TextField
        name="title"
        label="動画の名前"
        hint="メニュー登録のときに見分けるための名前です。"
        autoComplete="off"
        defaultValue={initial?.title}
        error={errors.title}
      />
      <fieldset aria-describedby={errors.source ? "source-error" : undefined}>
        <legend className="font-bold">{t("動画の種類")}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {Object.entries(videoSourceLabels).map(([value, label]) => (
            <label key={value} className={optionClass}>
              <input
                type="radio"
                name="source"
                value={value}
                checked={source === value}
                onChange={() => setSource(value)}
                data-invalid={Boolean(errors.source)}
                className="size-5 accent-brand"
              />
              {t(label)}
            </label>
          ))}
        </div>
        <FieldError id="source-error" message={errors.source} />
      </fieldset>
      {source === "other" && (
        <div className="card space-y-2">
          <label className="flex min-h-11 cursor-pointer items-start gap-3 font-bold">
            <input
              type="checkbox"
              name="terms"
              defaultChecked={initial?.source === "other"}
              aria-invalid={Boolean(errors.terms)}
              aria-describedby={errors.terms ? "terms-error" : undefined}
              className="mt-0.5 size-5 shrink-0 accent-brand"
            />
            {t("指導で使ってよい動画か、利用条件を確認した")}
          </label>
          <p className="text-sm text-slate-700">
            {t("投稿した人が削除や設定変更をすると、突然見られなくなることがあります。")}
          </p>
          <FieldError id="terms-error" message={errors.terms} />
        </div>
      )}
      <FieldError id="form-error" message={failed ?? state.message} />
      <button type="submit" className="btn-primary w-full" disabled={pending}>
        {pending ? t("保存中…") : submitLabel}
      </button>
    </form>
  );
}
