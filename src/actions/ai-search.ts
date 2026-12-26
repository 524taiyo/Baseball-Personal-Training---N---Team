"use server";

import { AI_TEXT_MAX_LENGTH, buildMessages, maskNames, parseTagIds } from "@/lib/ai-search";
import { requireEnv } from "@/lib/env";
import { listActiveMenus, listTags } from "@/lib/queries";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";

const MODEL = "@cf/google/gemma-4-26b-a4b-it";
const TIMEOUT_MS = 15_000;
const MANUAL = "下のタグから選んで探せます。";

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
      return { message: `AIは1日の上限まで使いました。明日また使えます。${MANUAL}` };
    }
    const tagIds = parseTagIds(await askAi(buildMessages(maskNames(text, names), tags)), tags);
    if (!tagIds) throw new Error("AIの答えを読み取れない");
    if (tagIds.length === 0) return { message: `合うタグが見つかりませんでした。${MANUAL}` };
    return { tagIds };
  } catch (error) {
    // 課題の文章やAIの答えは記録に残さない
    console.error("AI検索に失敗", error instanceof Error ? error.message : "不明");
    return { message: `AIで探せませんでした。少し待ってからもう一度押すか、${MANUAL}` };
  }
}

/**
 * 伏せるための名前。担当外の選手の名前が書かれても送らないよう、全員分をサーバーの中だけで使う。
 * 画面やAIには渡さない。
 */
async function listNames(): Promise<string[]> {
  const admin = createAdminClient();
  const [players, profiles] = await Promise.all([
    admin.from("players").select("name", { count: "exact" }),
    admin.from("profiles").select("display_name", { count: "exact" }),
  ]);
  if (players.error || profiles.error) throw new Error("名前の一覧を取得できない");
  // 一度に取得できる件数を超えたら、伏せ漏れを避けるため送らない
  if (players.data.length !== players.count || profiles.data.length !== profiles.count) {
    throw new Error("名前が多く、一度に取得できない");
  }
  return [
    ...players.data.map(({ name }) => name),
    ...profiles.data.map(({ display_name }) => display_name),
  ];
}

async function askAi(messages: { role: string; content: string }[]): Promise<unknown> {
  const base =
    process.env.CLOUDFLARE_AI_URL ??
    `https://api.cloudflare.com/client/v4/accounts/${requireEnv("CLOUDFLARE_ACCOUNT_ID")}/ai/v1`;
  const response = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${requireEnv("CLOUDFLARE_API_TOKEN")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      messages,
      temperature: 0,
      max_completion_tokens: 200,
      chat_template_kwargs: { enable_thinking: false },
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Cloudflareの応答 ${response.status}`);
  const body = (await response.json()) as { choices?: { message?: { content?: unknown } }[] };
  return body.choices?.[0]?.message?.content;
}
