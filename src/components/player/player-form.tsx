"use client";

import { useT } from "@/components/lang-provider";
import Link from "next/link";
import type { PlayerState } from "@/actions/players";
import { TextField } from "@/components/account/fields";
import { optionClass, OptionGroup } from "@/components/choices";
import { FieldError, textareaClass } from "@/components/ui";
import { useFormAction } from "@/components/use-form-action";
import {
  batsLabels,
  numberFields,
  POSITIONS,
  throwsLabels,
  type PlayerInitial,
} from "@/lib/player-form";

export function PlayerForm({
  action,
  initial,
  submitLabel,
  cancelHref,
}: {
  action: (state: PlayerState, form: FormData) => Promise<PlayerState>;
  initial?: PlayerInitial;
  submitLabel: string;
  cancelHref: string;
}) {
  const { state, pending, onSubmit, failed, formRef } = useFormAction(action, {} as PlayerState);
  const t = useT();
  const errors = state.errors ?? {};

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-6">
      <p className="text-slate-700">{t("「怪我・痛み」以外は、すべて入力してください。")}</p>
      <TextField name="name" label="氏名" defaultValue={initial?.name} error={errors.name} />

      <fieldset aria-describedby={errors.positions ? "positions-error" : undefined}>
        <legend className="font-bold">{t("ポジション（複数選べます）")}</legend>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {POSITIONS.map((position) => (
            <label key={position} className={optionClass}>
              <input
                type="checkbox"
                name="positions"
                value={position}
                defaultChecked={initial?.positions?.includes(position)}
                aria-invalid={Boolean(errors.positions)}
                className="size-5 accent-brand"
              />
              {t(position)}
            </label>
          ))}
        </div>
        <FieldError id="positions-error" message={errors.positions} />
      </fieldset>

      <OptionGroup
        name="throws"
        legend="投げる手"
        labels={throwsLabels}
        initial={initial?.throws ?? undefined}
        error={errors.throws}
      />
      <OptionGroup
        name="bats"
        legend="打席"
        labels={batsLabels}
        initial={initial?.bats ?? undefined}
        error={errors.bats}
      />

      <div className="grid grid-cols-2 gap-4">
        {numberFields.map(({ name, label, unit }) => (
          <TextField
            key={name}
            name={name}
            label={`${label}（${unit}）`}
            inputMode="decimal"
            autoComplete="off"
            defaultValue={initial?.[name] ?? undefined}
            error={errors[name]}
          />
        ))}
      </div>

      <div>
        <label htmlFor="injury_notes" className="font-bold">
          {t("怪我・痛み（任意）")}
        </label>
        <textarea
          id="injury_notes"
          name="injury_notes"
          rows={3}
          defaultValue={initial?.injury_notes}
          aria-invalid={Boolean(errors.injury_notes)}
          aria-describedby={errors.injury_notes ? "injury_notes-error" : undefined}
          className={textareaClass}
        />
        <FieldError id="injury_notes-error" message={errors.injury_notes} />
      </div>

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
