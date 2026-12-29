"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { statusOf, todayInTokyo } from "@/lib/assignments";
import { getFamilyItem } from "@/lib/queries";
import { notifyCoaches, notifyFamily } from "@/lib/push";
import { validateFile, videoFormat } from "@/lib/submissions";
import { createClient } from "@/lib/supabase/server";
import { getViewer, requireRole } from "@/lib/viewer";

const BUCKET = "submissions";
const RETRY = "送信できませんでした。電波のよい場所で、もう一度お試しください。";

export type Upload = { url: string; path: string; contentType: string };

/** 動画はサーバーを通さず、期限付きの送り先へブラウザから直接送る */
export async function prepareUpload(
  itemId: string,
  file: { name: string; type: string; size: number },
): Promise<Upload | { error: string }> {
  const invalid = validateFile(file);
  if (invalid) return { error: invalid };
  const viewer = await getViewer();
  if (!viewer) return { error: "ログインし直してから、もう一度お試しください。" };
  const item = await getFamilyItem(viewer.id, itemId);
  if (!item || statusOf(item.assignment, todayInTokyo()) !== "active") {
    return { error: "このメニューの期間が終わったか、配信が取り消されたため、送れません。" };
  }
  const { extension, contentType } = videoFormat(file)!;
  const path = `${item.assignment.player_id}/${item.menu_id}/${randomUUID()}.${extension}`;
  const supabase = await createClient();
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path);
  if (error) return { error: RETRY };
  return { url: data.signedUrl, path, contentType };
}

export async function completeUpload(path: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_video", { p_path: path });
  if (error) return { error: RETRY };
  const [playerId, menuId] = path.split("/") as [string, string];
  notifyCoaches(playerId, (await getViewer())?.id, { kind: "video", menuId });
  await removeUnusedFiles(path.slice(0, path.lastIndexOf("/")));
  revalidatePath("/family", "layout");
  return {};
}

/** 前回より古い動画と、送信の途中で止まったファイルを消す。失敗しても次の提出時に消える */
async function removeUnusedFiles(folder: string) {
  const [playerId, menuId] = folder.split("/") as [string, string];
  const supabase = await createClient();
  const [files, rows] = await Promise.all([
    supabase.storage.from(BUCKET).list(folder, { limit: 1000 }),
    supabase
      .from("video_submissions")
      .select("storage_path")
      .eq("player_id", playerId)
      .eq("menu_id", menuId),
  ]);
  if (files.error || rows.error) return;
  const used = new Set(rows.data.map((row) => row.storage_path));
  const stored = files.data.map((file) => ({
    path: `${folder}/${file.name}`,
    createdAt: Date.parse(file.created_at ?? ""),
  }));
  const oldestUsed = Math.min(
    ...stored.filter(({ path }) => used.has(path)).map(({ createdAt }) => createdAt),
  );
  // 残す動画より新しいファイルは、別の端末から送信中かもしれないため消さない
  const unused = stored
    .filter(({ path, createdAt }) => !used.has(path) && createdAt < oldestUsed)
    .map(({ path }) => path);
  if (unused.length > 0) await supabase.storage.from(BUCKET).remove(unused);
}

export async function deleteSubmission(id: string): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("video_submissions")
    .select("storage_path")
    .eq("id", id)
    .maybeSingle();
  if (!data) return false;
  // 先に動画そのものを消す。権限がなければ、下の記録の削除もDBが拒否する
  if (data.storage_path) {
    const removed = await supabase.storage.from(BUCKET).remove([data.storage_path]);
    if (removed.error || removed.data.length === 0) return false;
  }
  const { error } = await supabase.rpc("delete_submission", { p_submission_id: id });
  revalidatePath("/family", "layout");
  return !error;
}

export type FeedbackState = { error?: string; savedAt?: number };

export async function saveFeedback(
  id: string,
  _: FeedbackState,
  form: FormData,
): Promise<FeedbackState> {
  const feedback = String(form.get("feedback") ?? "").trim();
  if (!feedback) return { error: "返信を入力してください。" };
  if (feedback.length > 1000) return { error: "返信は1000文字以内にしてください。" };
  const viewer = await requireRole("coach");
  const supabase = await createClient();
  const { data: before } = await supabase
    .from("video_submissions")
    .select("player_id, menu_id, feedback")
    .eq("id", id)
    .maybeSingle();
  const { error } = await supabase.rpc("save_feedback", {
    p_submission_id: id,
    p_feedback: feedback,
  });
  if (error) return { error: "送信できませんでした。もう一度お試しください。" };
  // 書き直しでは知らせない
  if (before && !before.feedback) {
    notifyFamily(before.player_id, viewer, { kind: "feedback", menuId: before.menu_id });
  }
  revalidatePath("/coach", "layout");
  return { savedAt: Date.now() };
}

export async function markFeedbackRead(ids: string[]) {
  const supabase = await createClient();
  await supabase.rpc("mark_feedback_read", { p_submission_ids: ids });
  revalidatePath("/family", "layout");
}
