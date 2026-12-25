"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { PlayerState } from "@/actions/players";
import { TextField } from "@/components/account/fields";
import { FieldError } from "@/components/ui";
import { useFormAction } from "@/components/use-form-action";
import {
  batsLabels,
  numberFields,
  POSITIONS,
  throwsLabels,
  type PlayerValues,
} from "@/lib/player-form";

const optionClass =
  "flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border border-slate-400 bg-white px-3 font-bold has-checked:border-brand has-checked:bg-brand-soft";

export function PlayerForm({
  action,
  initial,
  submitLabel,
  cancelHref,
}: {
  action: (state: PlayerState, form: FormData) => Promise<PlayerState>;
  initial?: PlayerValues;
  submitLabel: string;
  cancelHref: string;
}) {
  const { state, pending, onSubmit } = useFormAction(action, {} as PlayerState);
  const form = useRef<HTMLFormElement>(null);
  const errors = state.errors ?? {};

  useEffect(() => {
    if (state.errors) {
      form.current?.querySelector<HTMLElement>("[aria-invalid=true], [data-invalid=true]")?.focus();
    }
  }, [state]);

  return (
    <form ref={form} onSubmit={onSubmit} noValidate className="space-y-6">
      <p className="text-slate-700">「怪我・痛み」以外は、すべて入力してください。</p>
      <TextField name="name" label="氏名" defaultValue={initial?.name} error={errors.name} />

      <fieldset aria-describedby={errors.positions ? "positions-error" : undefined}>
        <legend className="font-bold">ポジション（複数選べます）</legend>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {POSITIONS.map((position) => (
            <label key={position} className={optionClass}>
              <input
                type="checkbox"
                name="positions"
                value={position}
                defaultChecked={initial?.positions.includes(position)}
                aria-invalid={Boolean(errors.positions)}
                className="size-5 accent-brand"
              />
              {position}
            </label>
          ))}
        </div>
        <FieldError id="positions-error" message={errors.positions} />
      </fieldset>

      <RadioGroup
        name="throws"
        legend="投げる手"
        labels={throwsLabels}
        initial={initial?.throws}
        error={errors.throws}
      />
      <RadioGroup
        name="bats"
        legend="打席"
        labels={batsLabels}
        initial={initial?.bats}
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
            defaultValue={initial?.[name]}
            error={errors[name]}
          />
        ))}
      </div>

      <div>
        <label htmlFor="injury_notes" className="font-bold">
          怪我・痛み（任意）
        </label>
        <textarea
          id="injury_notes"
          name="injury_notes"
          rows={3}
          defaultValue={initial?.injury_notes}
          aria-invalid={Boolean(errors.injury_notes)}
          aria-describedby={errors.injury_notes ? "injury_notes-error" : undefined}
          className="mt-2 block w-full rounded-lg border border-slate-400 bg-white p-3 text-base"
        />
        <FieldError id="injury_notes-error" message={errors.injury_notes} />
      </div>

      <FieldError id="form-error" message={state.message} />
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="btn-primary flex-1" disabled={pending}>
          {pending ? "保存中…" : submitLabel}
        </button>
        <Link href={cancelHref} className="btn-secondary">
          保存せずに戻る
        </Link>
      </div>
    </form>
  );
}

function RadioGroup({
  name,
  legend,
  labels,
  initial,
  error,
}: {
  name: string;
  legend: string;
  labels: Record<string, string>;
  initial?: string;
  error?: string;
}) {
  return (
    <fieldset aria-describedby={error ? `${name}-error` : undefined}>
      <legend className="font-bold">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {Object.entries(labels).map(([value, label]) => (
          <label key={value} className={optionClass}>
            <input
              type="radio"
              name={name}
              value={value}
              defaultChecked={initial === value}
              data-invalid={Boolean(error)}
              className="size-5 accent-brand"
            />
            {label}
          </label>
        ))}
      </div>
      <FieldError id={`${name}-error`} message={error} />
    </fieldset>
  );
}
