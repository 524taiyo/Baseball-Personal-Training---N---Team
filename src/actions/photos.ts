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
import { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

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
  const supabase = await createClient();
  const { error } = await supabase.rpc("save_evaluation", {
    p_session_id: sessionId,
    p_evaluation: evaluation,
  });
  if (error) return { error: "保存できませんでした。もう一度お試しください。" };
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
  const menus = await supabase.storage.from("submissions").list(playerId, { limit: 1000 });
  const removed = await Promise.all([
    removeFolder(supabase, "photos", playerId),
    // 動画は「選手ID/メニューID/」の下にある
    ...(menus.data ?? []).map(({ name }) =>
      removeFolder(supabase, "submissions", `${playerId}/${name}`),
    ),
  ]);
  const remain = await supabase.rpc("player_files_remain", { p_player_id: playerId });
  refresh();
  return !menus.error && removed.every(Boolean) && remain.data === false;
}

export async function resumeCoaching(playerId: string): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("resume_coaching", { p_player_id: playerId });
  refresh();
  return !error;
}

async function removeFolder(supabase: Supabase, bucketName: string, folder: string) {
  const bucket = supabase.storage.from(bucketName);
  for (;;) {
    const { data, error } = await bucket.list(folder, { limit: 100 });
    if (error) return false;
    if (data.length === 0) return true;
    const removed = await bucket.remove(data.map(({ name }) => `${folder}/${name}`));
    if (removed.error || removed.data.length === 0) return false;
  }
}
