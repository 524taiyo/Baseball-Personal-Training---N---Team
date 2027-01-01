"use client";

import { FieldError } from "./ui";
import { useT } from "@/components/lang-provider";

export const optionClass =
  "flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border border-slate-400 bg-white px-3 font-bold has-checked:border-brand has-checked:bg-brand-soft";

const chipClass =
  "flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-400 bg-white px-3 text-sm font-bold has-checked:border-brand has-checked:bg-brand-soft";

export type Tag = { id: string; name: string };

export function TagChips({
  legend,
  tags,
  isChecked,
  onToggle,
  defaultIds,
}: {
  legend: string;
  tags: Tag[];
  /** 画面側で選択を管理するときに渡す。渡さなければ defaultIds から始まる */
  isChecked?: (id: string) => boolean;
  onToggle?: (id: string) => void;
  defaultIds?: string[];
}) {
  const t = useT();
  return (
    <fieldset>
      <legend className="font-bold">{legend}</legend>
      {tags.length === 0 && <p className="mt-2 text-slate-700">{t("タグはまだありません。")}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        {tags.map(({ id, name }) => (
          <label key={id} className={chipClass}>
            <input
              type="checkbox"
              name="tags"
              value={id}
              className="size-5 accent-brand"
              {...(isChecked
                ? { checked: isChecked(id), onChange: () => onToggle?.(id) }
                : { defaultChecked: defaultIds?.includes(id) })}
            />
            {name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function OptionGroup({
  name,
  legend,
  labels,
  initial = [],
  multiple = false,
  error,
}: {
  name: string;
  legend: string;
  labels: Record<string, string>;
  initial?: string | string[];
  /** 複数選べるようにする */
  multiple?: boolean;
  error?: string;
}) {
  const t = useT();
  return (
    <fieldset aria-describedby={error ? `${name}-error` : undefined}>
      <legend className="font-bold">{t(legend)}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {Object.entries(labels).map(([value, label]) => (
          <label key={value} className={optionClass}>
            <input
              type={multiple ? "checkbox" : "radio"}
              name={name}
              value={value}
              defaultChecked={[initial].flat().includes(value)}
              data-invalid={Boolean(error)}
              className="size-5 accent-brand"
            />
            {t(label)}
          </label>
        ))}
      </div>
      <FieldError id={`${name}-error`} message={error} />
    </fieldset>
  );
}
