import { createClient } from "@/lib/supabase/server";

/**
 * 開いた画面のお知らせを既読にする。本人の分だけが変わることは、DBが確かめる。
 * サーバーアクションにすると、ほかの送信の順番待ちや画面の描き直しが起きるため、分けている
 */
export async function POST(request: Request) {
  const { ids } = (await request.json()) as { ids?: unknown };
  if (!Array.isArray(ids) || ids.length > 50) return new Response(null, { status: 400 });
  const supabase = await createClient();
  const { error } = await supabase.rpc("mark_notices_read", { p_ids: ids.map(String) });
  return new Response(null, { status: error ? 400 : 204 });
}
