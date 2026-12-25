import type { ReactNode } from "react";

export const inputClass =
  "mt-2 block min-h-12 w-full rounded-lg border border-slate-400 bg-white px-3 text-base aria-invalid:border-red-700";

export const textareaClass =
  "mt-2 block w-full rounded-lg border border-slate-400 bg-white p-3 text-base aria-invalid:border-red-700";

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-2 font-bold text-red-700">
      {message}
    </p>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="rounded-lg bg-brand-soft p-4 font-bold text-brand-dark">
      {children}
    </p>
  );
}

export function EmptyCard({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="card">
      <p className="font-bold">{title}</p>
      {children && <p className="mt-1 text-slate-700">{children}</p>}
    </div>
  );
}
