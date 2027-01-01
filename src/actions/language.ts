"use server";

import { revalidatePath } from "next/cache";
import { rememberLang, saveLang } from "@/lib/i18n/server";
import { isLang, type Lang } from "@/lib/i18n/translate";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";

export async function setLanguage(lang: Lang): Promise<void> {
  if (!isLang(lang)) return;
  await rememberLang(lang);
  if (await getViewer()) await saveLang(await createClient(), lang);
  revalidatePath("/", "layout");
}
