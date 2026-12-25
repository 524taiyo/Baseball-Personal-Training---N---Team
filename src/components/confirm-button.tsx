"use client";

import { useId, useRef, useState, useTransition, type ReactNode } from "react";

/** 取り返しのつかない操作の前に確認する。onConfirm が false を返したら失敗を表示する */
export function ConfirmButton({
  label,
  title,
  body,
  confirmLabel,
  keepLabel,
  onConfirm,
  className = "btn-secondary",
}: {
  label: string;
  title: string;
  body: ReactNode;
  confirmLabel: string;
  keepLabel: string;
  onConfirm: () => Promise<boolean>;
  className?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  const titleId = useId();

  function handleConfirm() {
    startTransition(async () => {
      const ok = await onConfirm().catch(() => false);
      if (ok) dialog.current?.close();
      else setFailed(true);
    });
  }

  return (
    <>
      <button type="button" className={className} onClick={() => dialog.current?.showModal()}>
        {label}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        onClose={() => setFailed(false)}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl p-6 backdrop:bg-slate-900/50"
      >
        <h2 id={titleId} className="text-lg font-bold">
          {title}
        </h2>
        <p className="mt-2">{body}</p>
        {failed && (
          <p role="alert" className="mt-3 font-bold text-red-700">
            保存できませんでした。もう一度お試しください。
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" className="btn-secondary" onClick={() => dialog.current?.close()}>
            {keepLabel}
          </button>
          <button type="button" className="btn-danger" disabled={pending} onClick={handleConfirm}>
            {pending ? "保存中…" : confirmLabel}
          </button>
        </div>
      </dialog>
    </>
  );
}
