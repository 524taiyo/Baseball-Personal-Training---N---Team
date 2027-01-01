"use client";

import { useT } from "@/components/lang-provider";
import { deleteMeasurement, recordMeasurement, type MeasureState } from "@/actions/measurements";
import { TextField } from "@/components/account/fields";
import { ConfirmButton } from "@/components/confirm-button";
import { FieldError } from "@/components/ui";
import { useFormAction } from "@/components/use-form-action";
import type { Measurement } from "@/lib/measurements";

export function RecordForm({ playerId, latest }: { playerId: string; latest: Measurement }) {
  const { state, pending, onSubmit, failed, formRef } = useFormAction(
    recordMeasurement.bind(null, playerId),
    {} as MeasureState,
  );
  const t = useT();
  return (
    <details>
      <summary className="flex min-h-11 cursor-pointer items-center font-bold text-brand">
        {t("今日の記録を付ける")}
      </summary>
      <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-4 pt-2 pb-4">
        <div className="grid grid-cols-2 gap-4">
          <TextField
            name="current_speed_kmh"
            label="球速（km/h）"
            inputMode="decimal"
            autoComplete="off"
            defaultValue={latest.current_speed_kmh}
            error={state.errors?.current_speed_kmh}
          />
          <TextField
            name="weight_kg"
            label="体重（kg）"
            inputMode="decimal"
            autoComplete="off"
            defaultValue={latest.weight_kg}
            error={state.errors?.weight_kg}
          />
        </div>
        <p className="text-sm text-slate-700">
          {t("同じ日にもう一度付けると、上書きします。プロフィールの数字も変わります。")}
        </p>
        <FieldError id="record-error" message={failed ?? state.message} />
        <button type="submit" className="btn-primary w-full" disabled={pending}>
          {t(pending ? "保存中…" : "記録する")}
        </button>
        {state.savedAt && !pending && !failed && (
          <p role="status" className="font-bold text-brand-dark">
            {t("記録しました。")}
          </p>
        )}
      </form>
    </details>
  );
}

export function DeleteRecordButton({
  playerId,
  date,
  label,
}: {
  playerId: string;
  date: string;
  label: string;
}) {
  const t = useT();
  return (
    <ConfirmButton
      label="消す"
      title={t("{date}の記録を消しますか？", { date: label })}
      body="球速と体重の両方が消え、元に戻せません。プロフィールの数字は変わりません。"
      confirmLabel="記録を消す"
      keepLabel="残す"
      onConfirm={() => deleteMeasurement(playerId, date)}
      className="min-h-11 min-w-11 cursor-pointer text-sm font-bold text-alert underline"
    />
  );
}
