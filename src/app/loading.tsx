"use client";

import { useT } from "@/components/lang-provider";

export default function Loading() {
  const t = useT();
  return (
    <div role="status" className="card h-32 animate-pulse text-slate-600 motion-reduce:animate-none">
      {t("読み込み中…")}
    </div>
  );
}
