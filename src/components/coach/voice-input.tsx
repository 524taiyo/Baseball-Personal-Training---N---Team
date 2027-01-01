"use client";

import { useEffect, useRef, useState } from "react";
import { transcribeVoice } from "@/actions/voice";
import { useT } from "@/components/lang-provider";
import { FieldError } from "@/components/ui";
import { encodeWav, isSilent, VOICE_MAX_SECONDS, VOICE_SAMPLE_RATE } from "@/lib/voice";

type State = "idle" | "starting" | "recording" | "converting";

/** 話した内容を文字にして渡す。録音は30秒まで */
export function VoiceInput({ onText }: { onText: (text: string) => void }) {
  const t = useT();
  const [state, setState] = useState<State>("idle");
  const [left, setLeft] = useState(VOICE_MAX_SECONDS);
  const [message, setMessage] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  const closed = useRef(false);

  // 録音中に別の画面へ移ったら、マイクを止めて音声を捨てる
  useEffect(() => {
    closed.current = false;
    return () => {
      closed.current = true;
      recorder.current?.stream.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useEffect(() => {
    if (state !== "recording") return;
    const end = Date.now() + VOICE_MAX_SECONDS * 1000;
    const timer = setInterval(() => {
      const seconds = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds === 0) stop();
    }, 250);
    return () => clearInterval(timer);
  }, [state]);

  function stop() {
    if (recorder.current?.state === "recording") recorder.current.stop();
  }

  async function start() {
    setMessage("");
    setState("starting");
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (closed.current) return stopTracks(stream);
      const current = new MediaRecorder(stream);
      const parts: Blob[] = [];
      current.ondataavailable = ({ data }) => parts.push(data);
      current.onstop = () => {
        current.stream.getTracks().forEach((track) => track.stop());
        if (!closed.current) void convert(new Blob(parts, { type: current.mimeType }));
      };
      current.start();
      recorder.current = current;
      setLeft(VOICE_MAX_SECONDS);
      setState("recording");
    } catch (error) {
      if (stream) stopTracks(stream);
      setMessage(startErrorMessage(error));
      setState("idle");
    }
  }

  async function convert(recorded: Blob) {
    setState("converting");
    try {
      const samples = await readSamples(recorded);
      if (!samples || isSilent(samples)) {
        setMessage(t("声を録音できませんでした。マイクに近づいて、もう一度話してください。"));
        return;
      }
      const form = new FormData();
      form.set("voice", new Blob([encodeWav(samples)], { type: "audio/wav" }));
      const result = await transcribeVoice(form);
      if (closed.current) return;
      if (result.text) onText(result.text);
      setMessage(result.message ?? "");
    } catch {
      setMessage(t("文字にできませんでした。電波を確かめるか、文字で入力してください。"));
    } finally {
      setState("idle");
    }
  }

  const recording = state === "recording";
  return (
    <div className="space-y-2">
      <button
        type="button"
        className={recording ? "btn-danger w-full" : "btn-secondary w-full"}
        disabled={state === "starting" || state === "converting"}
        aria-describedby="voice-note"
        onClick={recording ? stop : start}
      >
        {
          {
            idle: t("話して入力"),
            starting: t("マイクを準備しています…"),
            recording: t("止める"),
            converting: t("文字にしています…"),
          }[state]
        }
      </button>
      {recording && (
        <p className="font-bold text-red-700">
          <span role="status">{t("録音しています。")}</span>
          {t("残り{left}秒", { left })}
        </p>
      )}
      <p id="voice-note" className="text-sm text-slate-700">
        {t("声をそのまま外部のAIへ送ります。")}
        <strong>{t("選手や保護者の名前を言わないでください。")}</strong>
        {t(`1回${VOICE_MAX_SECONDS}秒まで。`)}
      </p>
      <FieldError id="voice-error" message={message} />
    </div>
  );
}

/** 録音を音の波に戻す。すぐ止めたときなど、音が入っておらず戻せなければ null */
async function readSamples(recorded: Blob): Promise<Float32Array | null> {
  const decoder = new OfflineAudioContext(1, 1, VOICE_SAMPLE_RATE);
  const data = await recorded.arrayBuffer();
  return decoder.decodeAudioData(data).then(
    (audio) => audio.getChannelData(0),
    () => null,
  );
}

function stopTracks(stream: MediaStream) {
  stream.getTracks().forEach((track) => track.stop());
}

function startErrorMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError") {
    return "マイクが許可されていません。ブラウザの設定でこのサイトのマイクを許可するか、文字で入力してください。";
  }
  if (name === "NotFoundError") return "マイクが見つかりません。文字で入力してください。";
  return "録音を始められませんでした。ほかのアプリがマイクを使っていないか確かめるか、文字で入力してください。";
}
