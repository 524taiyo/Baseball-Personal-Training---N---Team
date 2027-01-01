"use client";

import { useTransition } from "react";
import { setLanguage } from "@/actions/language";
import { useT } from "@/components/lang-provider";

/** 日本語と英語の切り替え。読めない言語の画面からでも戻れるよう、行き先の言語で名前を付ける */
export function LangSwitch() {
  const { lang } = useT();
  const [pending, startTransition] = useTransition();
  const next = lang === "ja" ? "en" : "ja";
  return (
    <button
      type="button"
      lang={next}
      aria-label={next === "en" ? "Switch to English" : "日本語に切り替える"}
      disabled={pending}
      // 通信に失敗したら、言語が変わらないだけにする
      onClick={() => startTransition(() => setLanguage(next).catch(() => {}))}
      className="min-h-11 shrink-0 cursor-pointer rounded-lg px-2 text-sm font-bold text-board-sub hover:bg-white/10 disabled:opacity-60"
    >
      <span aria-hidden="true">
        <span className={lang === "ja" ? "text-accent" : ""}>JA</span>
        {" / "}
        <span className={lang === "en" ? "text-accent" : ""}>EN</span>
      </span>
    </button>
  );
}
