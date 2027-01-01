import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { en, enLong, enStaff } from "@/lib/i18n/en";
import { isLang, japanese, makeTranslate, type Lang, type Translate } from "@/lib/i18n/translate";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";

const COOKIE = "lang";
const english = makeTranslate("en", { ...en, ...enStaff, ...enLong });
export const translateFor = (lang: string): Translate => (lang === "en" ? english : japanese);

/** この人が選んだ言語 */
export const getLang = cache(async (): Promise<Lang> => {
  const chosen = (await cookies()).get(COOKIE)?.value;
  if (isLang(chosen)) return chosen;
  return (await getViewer())?.language === "en" ? "en" : "ja";
});

export const getT = async (): Promise<Translate> => translateFor(await getLang());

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
