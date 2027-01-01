"use client";

import { useT } from "@/components/lang-provider";
import { useState } from "react";
import { embedUrl, providerLabels, timeLabel, watchUrl, type Segment } from "@/lib/video";

/** 押されるまで動画のサービスに接続しない。区間が変わったら key で作り直すこと */
export function SegmentPlayer({ segment, title }: { segment: Segment; title: string }) {
  const t = useT();
  const [plays, setPlays] = useState(0);
  const service = providerLabels[segment.provider];
  const time = timeLabel(segment.time)?.replace("〜", t.lang === "en" ? "–" : "〜");
  const youtube = segment.provider === "youtube";
  const fallback = (
    <p className="text-sm text-slate-700">
      {t("ここで再生できないときは、")}
      <a
        href={watchUrl(segment)}
        target="_blank"
        rel="noreferrer"
        className="font-bold text-brand underline"
      >
        {t("{service}で開く", { service })}
      </a>
    </p>
  );
  return (
    <div className="space-y-2">
      {plays === 0 ? (
        <button
          type="button"
          onClick={() => setPlays(1)}
          className="flex aspect-video w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl bg-slate-900 font-bold text-white hover:bg-slate-800"
        >
          <span aria-hidden="true" className="text-4xl">
            ▶
          </span>
          {youtube ? t("動画を見る") : t("{service}の動画を見る", { service })}
          {time && t("（{time}）", { time })}
        </button>
      ) : youtube ? (
        <>
          <iframe
            key={plays}
            src={embedUrl(segment)}
            title={t("{name}の動画", { name: title })}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="aspect-video w-full rounded-xl bg-slate-900"
          />
          <button type="button" className="btn-secondary" onClick={() => setPlays(plays + 1)}>
            {t("もう一度最初から見る")}
          </button>
        </>
      ) : (
        <>
          {time && <p className="font-bold">{t("見る場面：{time}", { time })}</p>}
          {/* 映らないときに気づけるよう、長い枠より上に出す */}
          {fallback}
          {/* 投稿の文章も入るので、枠の中で縦に動かして見る。sandbox で、この画面を別のページへ移せなくする */}
          <iframe
            src={embedUrl(segment)}
            title={t("{name}の動画", { name: title })}
            allow="encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
            referrerPolicy="strict-origin-when-cross-origin"
            className="mx-auto h-[min(80svh,44rem)] w-full max-w-md rounded-xl border border-slate-200 bg-white"
          />
        </>
      )}
      {(youtube || plays === 0) && fallback}
    </div>
  );
}
