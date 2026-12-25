"use client";

import { useId, useState, useTransition } from "react";
import { createInvitation, type InviteTarget } from "@/actions/players";
import { inputClass } from "./ui";

export function InviteButton({
  target,
  label,
  note,
}: {
  target: InviteTarget;
  label: string;
  note: string;
}) {
  const [link, setLink] = useState<{ url: string; expires: string }>();
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const inputId = useId();

  function issue() {
    startTransition(async () => {
      const result = await createInvitation(target).catch(() => ({
        error: "リンクを発行できませんでした。もう一度お試しください。",
      }));
      if ("error" in result) {
        setMessage(result.error);
        return;
      }
      setMessage("");
      setLink({
        url: window.location.origin + result.path,
        expires: new Intl.DateTimeFormat("ja-JP", {
          timeZone: "Asia/Tokyo",
          month: "long",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        }).format(new Date(result.expiresAt)),
      });
    });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link!.url);
      setMessage("リンクをコピーしました。");
    } catch {
      setMessage("コピーできませんでした。リンクを長押しして選んでください。");
    }
  }

  return (
    <div className="space-y-3">
      <button type="button" className="btn-secondary" disabled={pending} onClick={issue}>
        {pending ? "発行中…" : label}
      </button>
      {link && (
        <div>
          <label htmlFor={inputId} className="text-sm font-bold">
            {note}
          </label>
          <input
            id={inputId}
            readOnly
            value={link.url}
            onFocus={(event) => event.target.select()}
            className={inputClass}
          />
          <p className="mt-2 text-sm text-slate-700">
            {link.expires}まで、1回だけ使えます。送る相手を間違えないよう確認してください。
          </p>
          <button type="button" className="btn-primary mt-3" onClick={copy}>
            リンクをコピーする
          </button>
        </div>
      )}
      <p role="status" className="font-bold text-brand-dark">
        {message}
      </p>
    </div>
  );
}
