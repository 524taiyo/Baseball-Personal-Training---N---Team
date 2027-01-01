"use client";

import { useT } from "@/components/lang-provider";

/** 入力の誤りや失敗の案内。サーバーから届いた日本語の文も、ここで選んだ言語にする */
export function FieldError({ id, message }: { id: string; message?: string }) {
  const t = useT();
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-2 font-bold text-red-700">
      {t(message)}
    </p>
  );
}
