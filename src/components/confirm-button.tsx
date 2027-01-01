"use client";

import { useT } from "@/components/lang-provider";
import { unstable_rethrow } from "next/navigation";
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
  pendingLabel = "保存中…",
}: {
  label: string;
  title: string;
  body: ReactNode;
  confirmLabel: string;
  keepLabel: string;
  onConfirm: () => Promise<boolean>;
  className?: string;
  pendingLabel?: string;
}) {
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  const titleId = useId();

  function handleConfirm() {
    startTransition(async () => {
      const ok = await onConfirm().catch((error: unknown) => {
        // 操作の後の画面の移動は、失敗として扱わない
        unstable_rethrow(error);
        return false;
      });
      if (ok) dialog.current?.close();
      else setFailed(true);
    });
  }

  return (
    <>
      <button type="button" className={className} onClick={() => dialog.current?.showModal()}>
        {t(label)}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        onClose={() => setFailed(false)}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl bg-white p-6 text-slate-900 backdrop:bg-slate-900/50"
      >
        <h2 id={titleId} className="text-lg font-bold">
          {t(title)}
        </h2>
        <p className="mt-2">{typeof body === "string" ? t(body) : body}</p>
        {failed && (
          <p role="alert" className="mt-3 font-bold text-red-700">
            {t("保存できませんでした。もう一度お試しください。")}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" className="btn-secondary" onClick={() => dialog.current?.close()}>
            {t(keepLabel)}
          </button>
          <button type="button" className="btn-danger" disabled={pending} onClick={handleConfirm}>
            {t(pending ? pendingLabel : confirmLabel)}
          </button>
        </div>
      </dialog>
    </>
  );
}
