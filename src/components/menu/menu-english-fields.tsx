"use client";

import { useEffect, useState, useTransition } from "react";
import { draftMenuEnglish } from "@/actions/menu-english";
import { TextField } from "@/components/account/fields";
import { useT } from "@/components/lang-provider";
import { FieldError, textareaClass } from "@/components/ui";
import { CONNECTION_FAILED } from "@/components/use-form-action";
import type { MenuEnglishText } from "@/lib/menu-english";
import type { MenuErrors } from "@/lib/menu-form";
import type { MenuSummary } from "@/lib/queries";

/** 英語の欄。AIは欄に下書きを入れるだけで、コーチが直して保存する */
export function MenuEnglishFields({
  initial,
  errors,
  readJapanese,
  onBusy,
}: {
  initial?: MenuSummary;
  errors: MenuErrors;
  /** いま入力してある日本語 */
  readJapanese: () => MenuEnglishText;
  /** 下書きの途中で保存されないようにする */
  onBusy: (busy: boolean) => void;
}) {
  const t = useT();
  const [english, setEnglish] = useState<MenuEnglishText>({
    name: initial?.name_en ?? "",
    purpose: initial?.purpose_en ?? "",
    instructions: initial?.instructions_en?.join("\n") ?? "",
  });
  const [message, setMessage] = useState<string>();
  const [drafted, setDrafted] = useState(false);
  const [pending, startTransition] = useTransition();
  const filled = Object.values(english).some(Boolean);
  const edit = (key: keyof MenuEnglishText) => (event: { target: { value: string } }) =>
    setEnglish({ ...english, [key]: event.target.value });

  useEffect(() => onBusy(pending), [pending, onBusy]);

  function draft() {
    setMessage(undefined);
    setDrafted(false);
    startTransition(async () => {
      try {
        const result = await draftMenuEnglish(readJapanese());
        setMessage(result.message);
        if (!result.draft) return;
        setEnglish({ ...result.draft, instructions: result.draft.instructions.join("\n") });
        setDrafted(true);
      } catch {
        setMessage(CONNECTION_FAILED);
      }
    });
  }

  return (
    <fieldset className="card space-y-4">
      <legend className="sr-only">{t("英語（任意）")}</legend>
      <div>
        <p aria-hidden="true" className="font-bold">
          {t("英語（任意）")}
        </p>
        <p className="text-sm text-slate-600">
          {t(
            "英語を選んだ保護者・選手に表示します。空のままなら、日本語で表示します。日本語を直したときは、英語も直してください。",
          )}
        </p>
      </div>
      <div className="space-y-2">
        <button type="button" className="btn-secondary w-full" disabled={pending} onClick={draft}>
          {pending
            ? t("英語にしています…")
            : filled
              ? t("AIで英語を作り直す")
              : t("AIで英語の下書きを作る")}
        </button>
        <p className="text-sm text-slate-600">
          {t("メニューの文章を外部のAIに送ります。選手の名前は書かないでください。")}
        </p>
        <FieldError id="english-error" message={message} />
        <p role="status" className="font-bold text-brand-dark empty:hidden">
          {drafted ? t("下書きを入れました。読んで直してから、保存してください。") : ""}
        </p>
      </div>
      <TextField
        name="name_en"
        label="英語のメニュー名"
        lang="en"
        autoComplete="off"
        readOnly={pending}
        value={english.name}
        onChange={edit("name")}
        error={errors.name_en}
      />
      {(
        [
          ["purpose", t("英語の目的"), 3],
          ["instructions", t("英語のやり方（1行に1つずつ）"), 6],
        ] as const
      ).map(([key, label, rows]) => (
        <div key={key}>
          <label htmlFor={`${key}_en`} className="font-bold">
            {label}
          </label>
          <textarea
            id={`${key}_en`}
            name={`${key}_en`}
            lang="en"
            rows={rows}
            readOnly={pending}
            value={english[key]}
            onChange={edit(key)}
            aria-invalid={Boolean(errors[`${key}_en`])}
            aria-describedby={errors[`${key}_en`] ? `${key}_en-error` : undefined}
            className={textareaClass}
          />
          <FieldError id={`${key}_en-error`} message={errors[`${key}_en`]} />
        </div>
      ))}
    </fieldset>
  );
}
