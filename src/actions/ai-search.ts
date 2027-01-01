"use server";

import { AI_TEXT_MAX_LENGTH, buildMessages, maskNames, parseTagIds } from "@/lib/ai-search";
import { askModel } from "@/lib/cloudflare";
import { listNames } from "@/lib/person-names";
import { listActiveMenus, listTags } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";

const MAX_TOKENS = 200;
const TIMEOUT_MS = 15_000;

export type TagSuggestion = { tagIds?: string[]; message?: string };

/** 課題の文章を、登録済みのタグに変換する。文章は保存せず、記録にも出さない */
export async function suggestTags(input: string): Promise<TagSuggestion> {
  const viewer = await getViewer();
  if (!viewer?.roles.includes("coach")) return { message: "コーチだけが使えます。" };
  const text = String(input).trim();
  if (!text) return { message: "課題を入力してください。" };
  if (text.length > AI_TEXT_MAX_LENGTH) {
    return { message: `課題は${AI_TEXT_MAX_LENGTH}文字以内にしてください。` };
  }
  try {
    const [allTags, menus, names] = await Promise.all([listTags(), listActiveMenus(), listNames()]);
    // メニューに付いていないタグは、選んでも何も見つからない
    const used = new Set(menus.flatMap((menu) => menu.tags.map(({ tag_id }) => tag_id)));
    const tags = allTags.filter(({ id }) => used.has(id));
    if (tags.length === 0) return { message: "タグの付いたメニューがまだありません。" };

    const supabase = await createClient();
    const allowed = await supabase.rpc("use_ai_search");
    if (allowed.error) throw new Error(`上限の確認に失敗: ${allowed.error.code}`);
    if (!allowed.data) {
      return {
        message: "AIは1日の上限まで使いました。明日また使えます。下のタグから選んで探せます。",
      };
    }
    const tagIds = parseTagIds(
      await askModel(buildMessages(maskNames(text, names), tags), MAX_TOKENS, TIMEOUT_MS),
      tags,
    );
    if (!tagIds) throw new Error("AIの答えを読み取れない");
    if (tagIds.length === 0)
      return { message: "合うタグが見つかりませんでした。下のタグから選んで探せます。" };
    return { tagIds };
  } catch (error) {
    // 課題の文章やAIの答えは記録に残さない
    console.error("AI検索に失敗", error instanceof Error ? error.message : "不明");
    return {
      message: "AIで探せませんでした。少し待ってからもう一度押すか、下のタグから選んで探せます。",
    };
  }
}
