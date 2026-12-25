"use client";

import { useState } from "react";
import { embedUrl, segmentLabel, watchUrl, type Segment } from "@/lib/video";

/** 押されるまでYouTubeに接続しない。区間が変わったら key で作り直すこと */
export function SegmentPlayer({ segment, title }: { segment: Segment; title: string }) {
  const [plays, setPlays] = useState(0);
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
          動画を見る（{segmentLabel(segment)}）
        </button>
      ) : (
        <>
          <iframe
            key={plays}
            src={embedUrl(segment)}
            title={`${title}の動画`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="aspect-video w-full rounded-xl bg-slate-900"
          />
          <button type="button" className="btn-secondary" onClick={() => setPlays(plays + 1)}>
            もう一度最初から見る
          </button>
        </>
      )}
      <p className="text-sm text-slate-700">
        ここで再生できないときは、
        <a
          href={watchUrl(segment)}
          target="_blank"
          rel="noreferrer"
          className="font-bold text-brand underline"
        >
          YouTubeで開く
        </a>
      </p>
    </div>
  );
}
