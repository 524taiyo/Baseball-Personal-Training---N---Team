"use client";

import Link from "next/link";
import type { PlayerState } from "@/actions/players";
import { TextField } from "@/components/account/fields";
import { OptionGroup } from "@/components/choices";
import { useT } from "@/components/lang-provider";
import { FieldError, inputClass } from "@/components/ui";
import { useFormAction } from "@/components/use-form-action";
import { areaLabels } from "@/lib/menu-areas";

/** 保護者の同意の前に扱えるのは、名前だけ */
export function NameForm({
  action,
  initial,
  coaches,
  submitLabel,
  cancelHref,
}: {
  action: (state: PlayerState, form: FormData) => Promise<PlayerState>;
  initial?: string;
  /** 管理者が登録するときに選ぶ、担当コーチ */
  coaches?: { id: string; display_name: string }[];
  submitLabel: string;
  cancelHref: string;
}) {
  const t = useT();
  const { state, pending, onSubmit, formRef, failed } = useFormAction(action, {} as PlayerState);
  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-6">
      <p className="text-slate-700">
        {t("登録できるのは名前だけです。身長・球速・怪我などは、保護者が同意した後に入力します。")}
      </p>
      <TextField
        name="name"
        label="氏名"
        autoComplete="off"
        defaultValue={initial}
        error={state.errors?.name}
      />
      {coaches && (
        <div>
          <label htmlFor="coach_id" className="font-bold">
            {t("担当コーチ")}
          </label>
          <select id="coach_id" name="coach_id" className={inputClass}>
            {coaches.map(({ id, display_name }) => (
              <option key={id} value={id}>
                {display_name}
              </option>
            ))}
          </select>
        </div>
      )}
      {coaches && (
        <OptionGroup
          name="areas"
          legend="担当する分野（複数選べます）"
          labels={areaLabels}
          multiple
          error={state.errors?.areas}
        />
      )}
      <FieldError id="form-error" message={failed ?? state.message} />
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="btn-primary flex-[1_0_auto]" disabled={pending}>
          {pending ? t("保存中…") : submitLabel}
        </button>
        <Link href={cancelHref} className="btn-secondary">
          {t("保存せずに戻る")}
        </Link>
      </div>
    </form>
  );
}
