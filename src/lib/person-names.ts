import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * AIへ送る文章で伏せるための名前。担当外の選手の名前が書かれても送らないよう、全員分をサーバーの中だけで使う。
 * 画面やAIには渡さない。
 */
export async function listNames(): Promise<string[]> {
  const admin = createAdminClient();
  const [players, profiles] = await Promise.all([
    admin.from("players").select("name", { count: "exact" }),
    admin.from("profiles").select("display_name", { count: "exact" }),
  ]);
  if (players.error || profiles.error) throw new Error("名前の一覧を取得できない");
  // 一度に取得できる件数を超えたら、伏せ漏れを避けるため送らない
  if (players.data.length !== players.count || profiles.data.length !== profiles.count) {
    throw new Error("名前が多く、一度に取得できない");
  }
  return [
    ...players.data.map(({ name }) => name),
    ...profiles.data.map(({ display_name }) => display_name),
  ];
}
