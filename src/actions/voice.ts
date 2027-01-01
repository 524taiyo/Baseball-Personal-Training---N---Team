"use server";

import { callCloudflare } from "@/lib/cloudflare";
import { getLang } from "@/lib/i18n/server";
import { listTags } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";
import { isVoiceWav } from "@/lib/voice";

const MODEL = "@cf/openai/whisper-large-v3-turbo";
const TIMEOUT_MS = 25_000;

export type Transcription = { text?: string; message?: string };

/** 話した内容を文字にする。音声も文字も保存せず、記録にも出さない */
export async function transcribeVoice(form: FormData): Promise<Transcription> {
  const viewer = await getViewer();
  if (!viewer?.roles.includes("coach")) return { message: "コーチだけが使えます。" };
  try {
    const file = form.get("voice");
    const bytes = file instanceof Blob ? new Uint8Array(await file.arrayBuffer()) : null;
    if (!bytes || !isVoiceWav(bytes)) {
      return { message: "音声を読み取れませんでした。もう一度話してください。" };
    }
    const [tags, supabase, lang] = await Promise.all([listTags(), createClient(), getLang()]);
    const allowed = await supabase.rpc("use_voice_input");
    if (allowed.error) throw new Error(`上限の確認に失敗: ${allowed.error.code}`);
    if (!allowed.data) {
      return { message: "音声入力は1日の上限まで使いました。文字で入力してください。" };
    }
    const answer = (await callCloudflare(
      `run/${MODEL}`,
      {
        audio: Buffer.from(bytes).toString("base64"),
        // 選んだ言語で話しているものとして聞き取る
        language: lang,
        // 声のない部分を除き、話していない文が作られるのを防ぐ
        vad_filter: true,
        // 野球の言葉を正しい表記にしやすくする
        initial_prompt: `${lang === "en" ? "A baseball coach is describing what a player needs to work on." : "野球の指導で、選手の課題を話しています。"}${tags.map(({ name }) => name).join("、")}。`,
      },
      TIMEOUT_MS,
    )) as { result?: { text?: unknown } };
    const text = answer.result?.text;
    if (typeof text !== "string") throw new Error("音声認識の答えを読み取れない");
    if (!text.trim()) {
      return { message: "声を聞き取れませんでした。マイクに近づいて、もう一度話してください。" };
    }
    return { text: text.trim() };
  } catch (error) {
    console.error("音声入力に失敗", error instanceof Error ? error.message : "不明");
    return { message: "文字にできませんでした。もう一度話すか、文字で入力してください。" };
  }
}
