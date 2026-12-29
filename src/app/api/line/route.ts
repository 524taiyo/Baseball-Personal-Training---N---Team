import { handleLineEvent, isLineReady, lineSecret } from "@/lib/line";
import { isFromLine } from "@/lib/line-code";

/** 公式LINEからの知らせを受け取る。署名のない通信は、中身を読まずに断る */
export async function POST(request: Request) {
  if (!isLineReady()) return new Response(null, { status: 404 });
  const body = await request.text();
  if (!isFromLine(body, request.headers.get("x-line-signature"), lineSecret())) {
    return new Response(null, { status: 401 });
  }
  const { events = [] } = JSON.parse(body) as { events?: Parameters<typeof handleLineEvent>[0][] };
  const results = await Promise.allSettled(events.map(handleLineEvent));
  if (results.some(({ status }) => status === "rejected")) {
    console.error("公式LINEからの知らせを処理できませんでした");
  }
  return new Response(null, { status: 200 });
}
