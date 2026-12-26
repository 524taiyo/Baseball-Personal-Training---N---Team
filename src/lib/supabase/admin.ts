import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { requireEnv, supabaseUrl } from "@/lib/env";

/** RLSを通らない接続。招待の確認・登録、パスワード再設定、AIへ送る前に伏せる名前の取得だけに使う */
export function createAdminClient() {
  return createClient<Database>(
    supabaseUrl(),
    requireEnv("SUPABASE_SECRET_KEY"),
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
