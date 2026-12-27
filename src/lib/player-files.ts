import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

type Supabase = SupabaseClient<Database>;

export async function removeFolder(supabase: Supabase, bucketName: string, folder: string) {
  const bucket = supabase.storage.from(bucketName);
  for (;;) {
    const { data, error } = await bucket.list(folder, { limit: 100 });
    if (error) return false;
    if (data.length === 0) return true;
    const removed = await bucket.remove(data.map(({ name }) => `${folder}/${name}`));
    if (removed.error || removed.data.length === 0) return false;
  }
}

/** 選手の写真と動画のファイルをすべて消す。1つでも失敗したら false */
export async function removeAllFiles(supabase: Supabase, playerId: string): Promise<boolean> {
  const menus = await supabase.storage.from("submissions").list(playerId, { limit: 1000 });
  const removed = await Promise.all([
    removeFolder(supabase, "photos", playerId),
    // 動画は「選手ID/メニューID/」の下にある
    ...(menus.data ?? []).map(({ name }) =>
      removeFolder(supabase, "submissions", `${playerId}/${name}`),
    ),
  ]);
  return !menus.error && removed.every(Boolean);
}
