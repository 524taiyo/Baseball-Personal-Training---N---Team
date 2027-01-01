"use server";

import { revalidatePath } from "next/cache";
import { removeAllFiles } from "@/lib/player-files";
import { createClient } from "@/lib/supabase/server";

function refresh() {
  revalidatePath("/family", "layout");
  revalidatePath("/coach", "layout");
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
