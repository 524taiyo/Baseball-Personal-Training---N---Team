"use client";

import { useT } from "@/components/lang-provider";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";
import { completeUpload, prepareUpload } from "@/actions/submissions";
import { FieldError, Notice } from "@/components/ui";
import { usePrepared } from "@/components/use-prepared";
import { compressVideo } from "@/lib/compress-video";
import { MAX_SECONDS, validateChoice, validateDuration } from "@/lib/submissions";

type State =
  | { step: "idle" | "checking" | "done" }
  | { step: "ready"; file: File; url: string }
  | { step: "compressing" | "sending"; file: File; url: string; percent: number };

const FAILED = "送信できませんでした。電波のよい場所で、もう一度「送る」を押してください。";

export function SubmitVideo({ itemId, replaces }: { itemId: string; replaces?: string }) {
  const t = useT();
  const router = useRouter();
  const inputId = useId();
  const prepared = usePrepared();
  const previewUrl = useRef<string>(undefined);
  // 通信が切れて送り直すときに、もう一度小さくしなくて済むように残す
  const compressed = useRef<{ from: File; to: File }>(undefined);
  const [state, setState] = useState<State>({ step: "idle" });
  const [error, setError] = useState<string>();

  const releasePreview = () => previewUrl.current && URL.revokeObjectURL(previewUrl.current);
  useEffect(() => () => void releasePreview(), []);

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // 同じ動画をもう一度選べるようにする
    if (!file) return;
    releasePreview();
    setState({ step: "checking" });
    const url = URL.createObjectURL(file);
    previewUrl.current = url;
    const problem = validateChoice(file) ?? validateDuration(await readDuration(url));
    setError(problem ?? undefined);
    setState(problem ? { step: "idle" } : { step: "ready", file, url });
  }

  async function send(file: File, url: string) {
    setError(undefined);
    try {
      if (compressed.current?.from !== file) {
        setState({ step: "compressing", file, url, percent: 0 });
        const smaller = await compressVideo(file, (percent) =>
          setState({ step: "compressing", file, url, percent }),
        );
        compressed.current = { from: file, to: smaller ?? file };
      }
      const { to } = compressed.current;
      setState({ step: "sending", file, url, percent: 0 });
      const upload = await prepareUpload(itemId, { name: to.name, type: to.type, size: to.size });
      if ("error" in upload) throw new SubmitError(upload.error);
      await put(upload.url, upload.contentType, to, (percent) =>
        setState({ step: "sending", file, url, percent }),
      );
      const result = await completeUpload(upload.path);
      if (result.error) throw new SubmitError(result.error);
      compressed.current = undefined;
      releasePreview();
      setState({ step: "done" });
      router.refresh();
    } catch (problem) {
      setError(problem instanceof SubmitError ? problem.message : FAILED);
      setState({ step: "ready", file, url });
    }
  }

  const sending = state.step === "sending" || state.step === "compressing";
  const chosen = state.step === "ready" || sending ? state : null;
  return (
    <div className="card space-y-4">
      <h2 className="font-bold">{t("練習動画を送る")}</h2>
      {state.step === "done" && (
        <Notice>{t("動画を送りました。コーチの返信を待ちましょう。")}</Notice>
      )}
      <p className="text-slate-700">
        {t("{seconds}秒以内で、体全体がうつるように撮ってください。", { seconds: MAX_SECONDS })}
      </p>
      {replaces && (
        <p className="text-slate-700">
          {t(
            "残るのは最新と前回の2本です。送ると、{date}の動画は消えます（コーチの返信は残ります）。",
            { date: replaces },
          )}
        </p>
      )}
      <FieldError id="video-error" message={error} />
      {chosen && (
        <video
          src={chosen.url}
          controls
          playsInline
          aria-label={t("送る動画の確認")}
          className="mx-auto max-h-96 rounded-lg bg-slate-900"
        />
      )}
      {sending && (
        <div>
          <progress
            value={state.percent}
            max={100}
            aria-label={t(state.step === "sending" ? "送信の進み具合" : "準備の進み具合")}
            className="h-3 w-full accent-brand"
          />
          <p role="status" className="font-bold">
            {t(
              state.step === "sending"
                ? "送信中… {percent}%（この画面を開いたままにしてください）"
                : "動画を小さくしています… {percent}%（この画面を開いたままにしてください）",
              { percent: state.percent },
            )}
          </p>
        </div>
      )}
      {chosen && !sending && (
        <button
          type="button"
          className="btn-primary w-full"
          onClick={() => send(chosen.file, chosen.url)}
        >
          {t("この動画を送る")}
        </button>
      )}
      {!sending && (
        <div>
          <input
            id={inputId}
            type="file"
            accept="video/*"
            onChange={choose}
            disabled={!prepared || state.step === "checking"}
            aria-describedby={error ? "video-error" : undefined}
            className="peer sr-only"
          />
          <label
            htmlFor={inputId}
            className={`w-full peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand ${
              chosen ? "btn-secondary" : "btn-primary"
            }`}
          >
            {t(
              !prepared
                ? "準備中…"
                : state.step === "checking"
                  ? "確認中…"
                  : chosen
                    ? "別の動画にする"
                    : "動画を撮る・選ぶ",
            )}
          </label>
        </div>
      )}
    </div>
  );
}

class SubmitError extends Error {}

function readDuration(url: string): Promise<number | null> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    const timer = setTimeout(() => resolve(null), 15_000);
    const finish = (value: number | null) => {
      clearTimeout(timer);
      resolve(value);
    };
    video.preload = "metadata";
    video.onloadedmetadata = () => finish(video.duration);
    video.onerror = () => finish(null);
    video.src = url;
    video.load();
  });
}

/** 進み具合を表示するため、fetch ではなく XMLHttpRequest を使う */
function put(url: string, type: string, file: File, onProgress: (percent: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("PUT", url);
    request.setRequestHeader("Content-Type", type);
    request.upload.onprogress = (event) =>
      event.lengthComputable && onProgress(Math.round((event.loaded / event.total) * 100));
    request.onload = () => (request.status < 300 ? resolve() : reject(new Error("upload")));
    request.onerror = () => reject(new Error("network"));
    request.send(file);
  });
}
