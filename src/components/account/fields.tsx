"use client";

import { useT } from "@/components/lang-provider";
import { PASSWORD_MIN_LENGTH } from "@/lib/account-form";
import { FieldError, inputClass } from "@/components/ui";

export function TextField({
  name,
  label,
  error,
  hint,
  ...input
}: {
  name: string;
  label: string;
  error?: string;
  hint?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  const t = useT();
  const describedBy = [hint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(" ");
  return (
    <div>
      <label htmlFor={name} className="font-bold">
        {t(label)}
      </label>
      {hint && (
        <p id={`${name}-hint`} className="text-sm text-slate-600">
          {t(hint)}
        </p>
      )}
      <input
        id={name}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy || undefined}
        className={inputClass}
        {...input}
      />
      <FieldError id={`${name}-error`} message={error} />
    </div>
  );
}

export function NewPasswordField({ error }: { error?: string }) {
  return (
    <TextField
      name="password"
      label="新しいパスワード"
      hint={`${PASSWORD_MIN_LENGTH}文字以上`}
      type="password"
      autoComplete="new-password"
      error={error}
    />
  );
}
