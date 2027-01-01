"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  parseMenu,
  parseVideo,
  validateTagName,
  type MenuErrors,
  type VideoErrors,
} from "@/lib/menu-form";
import { getT } from "@/lib/i18n/server";
import type { Side } from "@/lib/library";
import { createClient } from "@/lib/supabase/server";

// 直せるのが管理者と、追加したコーチだけであることは、DBのRLSが強制する

const SAVE_FAILED = "保存できませんでした。画面を読み込み直して、もう一度お試しください。";
const DUPLICATE = "23505";

export type MenuState = { errors?: MenuErrors; message?: string };

export async function saveMenu(
  menuId: string | null,
  returnTo: string,
  _: MenuState,
  form: FormData,
): Promise<MenuState> {
  const parsed = parseMenu(form);
  if (parsed.errors) return { errors: parsed.errors };
  const { name, areas, purpose, instructions, tagIds, video, english } = parsed.values;
  const supabase = await createClient();
  const { error } = await supabase.rpc("save_menu", {
    p_name: name,
    p_areas: areas,
    p_purpose: purpose,
    p_instructions: instructions,
    p_tag_ids: tagIds,
    ...(video && {
      p_video_id: video.id,
      p_start_seconds: video.time?.start,
      p_end_seconds: video.time?.end,
    }),
    ...(english && {
      p_name_en: english.name,
      p_purpose_en: english.purpose,
      p_instructions_en: english.instructions,
    }),
    ...(menuId && { p_menu_id: menuId }),
  });
  if (error?.code === DUPLICATE) {
    return {
      errors: {
        name: "同じ名前のメニューがあります（使わないメニューも含みます）。別の名前にしてください。",
      },
    };
  }
  if (error) return { message: SAVE_FAILED };
  redirect(`${returnTo}?saved=1`);
}

export async function setMenuArchived(menuId: string, archived: boolean): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("training_menus")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", menuId)
    .select("id");
  revalidatePath("/admin/menus", "layout");
  revalidatePath("/coach/menus", "layout");
  return !error && data.length > 0;
}

export type VideoState = { errors?: VideoErrors; message?: string };

export async function saveVideo(
  videoId: string | null,
  side: Side,
  _: VideoState,
  form: FormData,
): Promise<VideoState> {
  const parsed = parseVideo(form);
  if (parsed.errors) return { errors: parsed.errors };
  const supabase = await createClient();
  const videos = supabase.from("videos");
  const { data, error } = await (
    videoId ? videos.update(parsed.values).eq("id", videoId) : videos.insert(parsed.values)
  )
    .select("id")
    .single();
  if (error?.code === DUPLICATE) {
    return { errors: { url: "この動画は登録済みです。動画の一覧から選んでください。" } };
  }
  if (error) return { message: SAVE_FAILED };
  redirect(`/${side}/videos/${data.id}?saved=1`);
}

/** メニューで使っている動画は、DBの外部キーが削除を止める */
export async function deleteVideo(videoId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("videos").delete().eq("id", videoId).select("id");
  revalidatePath("/admin/videos", "layout");
  revalidatePath("/coach/videos", "layout");
  return !error && data.length > 0;
}

export type TagState = { error?: string; savedAt?: number };

export async function saveTag(
  tagId: string | null,
  _: TagState,
  form: FormData,
): Promise<TagState> {
  const name = String(form.get("name") ?? "").trim();
  const invalid = validateTagName(name);
  if (invalid) return { error: invalid };
  const supabase = await createClient();
  const tags = supabase.from("tags");
  const { error } = await (tagId ? tags.update({ name }).eq("id", tagId) : tags.insert({ name }))
    .select("id")
    .single();
  if (error?.code === DUPLICATE)
    return { error: (await getT())("「{name}」は登録済みです。", { name }) };
  if (error) return { error: SAVE_FAILED };
  revalidatePath("/admin/tags");
  revalidatePath("/coach/tags");
  return { savedAt: Date.now() };
}

export async function deleteTag(tagId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("tags").delete().eq("id", tagId).select("id");
  revalidatePath("/admin/tags");
  revalidatePath("/coach/tags");
  return !error && data.length > 0;
}
