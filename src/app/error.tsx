"use client";

import { useT } from "@/components/lang-provider";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const t = useT();
  return (
    <div role="alert" className="card space-y-4">
      <h1 className="text-xl font-bold">{t("画面を表示できませんでした")}</h1>
      <p>{t("通信の状態を確認して、もう一度お試しください。")}</p>
      <button type="button" className="btn-primary" onClick={reset}>
        {t("もう一度読み込む")}
      </button>
    </div>
  );
}
