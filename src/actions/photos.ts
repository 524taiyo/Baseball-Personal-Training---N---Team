"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { todayInTokyo } from "@/lib/assignments";
import { CONSENT_VERSION } from "@/lib/consent";
import {
  angles,
  EVALUATION_MAX_LENGTH,
  MAX_STORED_BYTES,
  stripJpegMetadata,
  validateTakenOn,
  type Angle,
} from "@/lib/photos";
import { removeAllFiles, removeFolder } from "@/lib/player-files";
import { notifyCoaches, notifyFamily } from "@/lib/push";
import { createClient } from "@/lib/supabase/server";
import { getViewer, requireRole } from "@/lib/viewer";

function refresh() {
  revalidatePath("/family", "layout");
  revalidatePath("/coach", "layout");
}

export async function giveConsent(playerId: string): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("give_photo_consent", {
    p_player_id: playerId,
    p_version: CONSENT_VERSION,
  });
  refresh();
  return !error;
}

/** 写真ファイルを消してから取り消す。1枚でも残っていれば、DBが取り消しを止める */
export async function withdrawConsent(playerId: string): Promise<boolean> {
  const supabase = await createClient();
  if (!(await removeFolder(supabase, "photos", playerId))) return false;
  const { error } = await supabase.rpc("withdraw_photo_consent", { p_player_id: playerId });
  refresh();
  return !error;
}

export async function savePhoto(playerId: string, form: FormData): Promise<{ error?: string }> {
  const takenOn = String(form.get("takenOn") ?? "");
  const angle = form.get("angle") as Angle;
  const file = form.get("photo");
  const invalidDate = validateTakenOn(takenOn, todayInTokyo());
  if (invalidDate) return { error: invalidDate };
  if (!angles.includes(angle) || !(file instanceof File) || file.size > MAX_STORED_BYTES) {
    return { error: "この写真は登録できません。別の写真を選んでください。" };
  }
  const photo = stripJpegMetadata(new Uint8Array(await file.arrayBuffer()));
  if (!photo) return { error: "この写真は登録できません。別の写真を選んでください。" };

  const supabase = await createClient();
  const bucket = supabase.storage.from("photos");
  const path = `${playerId}/${randomUUID()}.jpg`;
  const uploaded = await bucket.upload(path, photo, { contentType: "image/jpeg" });
  const saved =
    !uploaded.error &&
    (await supabase.rpc("save_photo", { p_path: path, p_taken_on: takenOn, p_angle: angle }));
  if (!saved || saved.error) {
    if (!uploaded.error) await bucket.remove([path]);
    return { error: "登録できませんでした。同意の状態と電波を確かめて、もう一度お試しください。" };
  }
  if (saved.data) await bucket.remove([saved.data]);
  // 同じ日の2枚目からは知らせない
  const { data: session, error } = await supabase
    .from("photo_sessions")
    .select("photos:body_photos (angle)")
    .eq("player_id", playerId)
    .eq("taken_on", takenOn)
    .maybeSingle();
  if (error) console.error("写真の枚数を確かめられませんでした", error.code);
  if (session?.photos.length === 1 && !saved.data) {
    notifyCoaches(playerId, (await getViewer())?.id, { kind: "photo" });
  }
  refresh();
  return {};
}

export async function deletePhotos(sessionId: string): Promise<boolean> {
  const supabase = await createClient();
  const photos = await supabase
    .from("body_photos")
    .select("storage_path")
    .eq("session_id", sessionId);
  if (photos.error) return false;
  const paths = photos.data.map(({ storage_path }) => storage_path);
  if (paths.length > 0 && (await supabase.storage.from("photos").remove(paths)).error) return false;
  const { error } = await supabase.rpc("delete_session_photos", { p_session_id: sessionId });
  refresh();
  return !error;
}

export type EvaluationState = { error?: string; savedAt?: number };

export async function saveEvaluation(
  sessionId: string,
  _: EvaluationState,
  form: FormData,
): Promise<EvaluationState> {
  const evaluation = String(form.get("evaluation") ?? "").trim();
  if (!evaluation) return { error: "評価を入力してください。" };
  if (evaluation.length > EVALUATION_MAX_LENGTH) {
    return { error: `評価は${EVALUATION_MAX_LENGTH}文字以内にしてください。` };
  }
  const viewer = await requireRole("coach");
  const supabase = await createClient();
  const { data: before } = await supabase
    .from("photo_sessions")
    .select("player_id, evaluation")
    .eq("id", sessionId)
    .maybeSingle();
  const { error } = await supabase.rpc("save_evaluation", {
    p_session_id: sessionId,
    p_evaluation: evaluation,
  });
  if (error) return { error: "保存できませんでした。もう一度お試しください。" };
  // 書き直しでは知らせない
  if (before && !before.evaluation) {
    notifyFamily(before.player_id, viewer, { kind: "evaluated" });
  }
  refresh();
  return { savedAt: Date.now() };
}

/** 終了の状態にしてからファイルを消す。途中で失敗したら、選手の画面からやり直せる */
export async function endCoaching(playerId: string): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("end_coaching", { p_player_id: playerId });
  if (error) return false;
  await removePlayerFiles(playerId);
  refresh();
  return true;
}

export async function removePlayerFiles(playerId: string): Promise<boolean> {
  const supabase = await createClient();
  const removed = await removeAllFiles(supabase, playerId);
  const remain = await supabase.rpc("player_files_remain", { p_player_id: playerId });
  refresh();
  return removed && remain.data === false;
}

export async function resumeCoaching(playerId: string): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("resume_coaching", { p_player_id: playerId });
  refresh();
  return !error;
}
