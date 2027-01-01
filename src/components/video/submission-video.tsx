"use client";

import { useT } from "@/components/lang-provider";
import { useState } from "react";

export function SubmissionVideo({ url, label }: { url: string; label: string }) {
  const t = useT();
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div role="alert" className="card space-y-2 text-sm">
        <p className="font-bold">{t("再生できませんでした。")}</p>
        <p>
          {t("画面を読み込み直してください。それでも見られないときは、動画を直接開いてください。")}
        </p>
        <a href={url} target="_blank" rel="noreferrer" className="font-bold text-brand underline">
          {t("動画を直接開く")}
        </a>
      </div>
    );
  }
  return (
    <video
      // iPhoneでも最初の1コマを表示させる
      src={`${url}#t=0.001`}
      controls
      playsInline
      preload="metadata"
      aria-label={label}
      onError={() => setFailed(true)}
      className="max-h-[70vh] w-full rounded-lg bg-slate-900"
    />
  );
}
