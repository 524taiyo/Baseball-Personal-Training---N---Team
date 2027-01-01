import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { en, enLong } from "@/lib/i18n/en";
import { isLang, japanese, makeTranslate, type Lang, type Translate } from "@/lib/i18n/translate";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";

const COOKIE = "lang";
const english = makeTranslate("en", { ...en, ...enLong });
export const translateFor = (lang: string): Translate => (lang === "en" ? english : japanese);

/** 保護者・選手と、ログイン前の人だけが言語を選べる。コーチと管理者の画面は、まだ日本語だけ */
export const canChooseLang = cache(async (): Promise<boolean> => {
  const viewer = await getViewer();
  return !viewer || viewer.roles.length === 0 || viewer.roles.includes("guardian");
});

/** この人が選んだ言語。見出しなど、どの画面にも出る部分に使う */
export const getOwnLang = cache(async (): Promise<Lang> => {
  if (!(await canChooseLang())) return "ja";
  const chosen = (await cookies()).get(COOKIE)?.value;
  if (isLang(chosen)) return chosen;
  return (await getViewer())?.language === "en" ? "en" : "ja";
});

/** 開いている画面の言語 */
export const getT = cache(async (): Promise<Translate> => {
  // proxy.ts が入れる、画面の場所
  const japaneseOnly = (await headers()).get("x-side") === "staff";
  return translateFor(japaneseOnly ? "ja" : await getOwnLang());
});

export async function rememberLang(lang: Lang) {
  (await cookies()).set(COOKIE, lang, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 400 * 24 * 60 * 60,
  });
}

/** 通知も同じ言語で届くように、ログインした人の設定に入れる */
export async function saveLang(
  supabase: Awaited<ReturnType<typeof createClient>>,
  lang?: Lang,
): Promise<void> {
  const chosen = lang ?? (await cookies()).get(COOKIE)?.value;
  if (isLang(chosen)) await supabase.rpc("set_language", { p_language: chosen });
}
