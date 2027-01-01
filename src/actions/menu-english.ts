"use server";

import { maskNames } from "@/lib/ai-search";
import { askModel } from "@/lib/cloudflare";
import {
  buildTranslationMessages,
  parseTranslation,
  toLines,
  type MenuEnglish,
  type MenuEnglishText,
} from "@/lib/menu-english";
import { listNames } from "@/lib/person-names";
import { createClient } from "@/lib/supabase/server";

const TIMEOUT_MS = 40_000;
const MAX_TOKENS = 3000;

export type EnglishDraft = { draft?: MenuEnglish; message?: string };

/** メニューの文章から、英語の下書きを作る。保存はしない。使える人と回数は、DBが判定する */
export async function draftMenuEnglish(input: MenuEnglishText): Promise<EnglishDraft> {
  const name = String(input.name).trim();
  const purpose = String(input.purpose).trim();
  const instructions = toLines(String(input.instructions));
  if (!name || !purpose || instructions.length === 0) {
    return { message: "先に、メニュー名・目的・やり方を日本語で入力してください。" };
  }
  if (
    name.length > 100 ||
    purpose.length > 500 ||
    instructions.length > 20 ||
    instructions.some((line) => line.length > 300)
  ) {
    return { message: "日本語の文章が長すぎます。短くしてから、もう一度押してください。" };
  }
  try {
    const supabase = await createClient();
    const allowed = await supabase.rpc("use_menu_translation");
    if (allowed.error) throw new Error(`上限の確認に失敗: ${allowed.error.code}`);
    if (!allowed.data) {
      return { message: "AIは1日の上限まで使いました。明日また使うか、自分で入力してください。" };
    }
    const names = await listNames();
    const mask = (text: string) => maskNames(text, names);
    const messages = buildTranslationMessages({
      name: mask(name),
      purpose: mask(purpose),
      instructions: instructions.map(mask),
    });
    const draft = parseTranslation(
      await askModel(messages, MAX_TOKENS, TIMEOUT_MS),
      instructions.length,
    );
    if (!draft) throw new Error("AIの答えを読み取れない");
    return { draft };
  } catch (error) {
    // 文章やAIの答えは記録に残さない
    console.error("英語の下書きに失敗", error instanceof Error ? error.message : "不明");
    return {
      message: "英語にできませんでした。少し待ってからもう一度押すか、自分で入力してください。",
    };
  }
}
