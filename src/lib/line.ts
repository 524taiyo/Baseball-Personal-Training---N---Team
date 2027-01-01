import "server-only";
import { requireEnv, siteUrl } from "@/lib/env";
import { translateFor } from "@/lib/i18n/server";
import { linkMessage, readLinkMessage } from "@/lib/line-code";
import type { Notice } from "@/lib/notices";
import { createAdminClient } from "@/lib/supabase/admin";

/** 公式LINEのキーが入っているか。なければ、LINEの案内を出さず、アプリの通知だけを使う */
export const isLineReady = () =>
  Boolean(process.env.LINE_CHANNEL_ID && process.env.LINE_CHANNEL_SECRET);

export const lineSecret = () => requireEnv("LINE_CHANNEL_SECRET");

async function request(path: string, init: RequestInit) {
  const response = await fetch(`${process.env.LINE_API_URL ?? "https://api.line.me"}${path}`, {
    ...init,
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
  // 送った内容は、例外にも記録にも含めない
  if (!response.ok) throw new Error(`LINEの応答 ${response.status}`);
  return response.json();
}

let token: { value: string; until: number } | undefined;

/** 15分だけ使えるトークン。長く使えるキーを置かずに済む */
async function getToken(): Promise<string> {
  if (token && token.until > Date.now()) return token.value;
  const { access_token, expires_in } = (await request("/oauth2/v3/token", {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: requireEnv("LINE_CHANNEL_ID"),
      client_secret: lineSecret(),
    }),
  })) as { access_token: string; expires_in: number };
  token = { value: access_token, until: Date.now() + (expires_in - 60) * 1000 };
  return access_token;
}

async function call(path: string, body?: object) {
  return request(path, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${await getToken()}`, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
}

let basicId: string | undefined;

/** 友だち追加と、つなぐための文を入れたトーク画面のリンク。LINEにつながらなければ null */
export async function getLineUrls(userId: string) {
  try {
    basicId ??= ((await call("/v2/bot/info")) as { basicId: string }).basicId;
    const account = encodeURIComponent(basicId);
    const text = encodeURIComponent(linkMessage(userId, lineSecret()));
    return {
      friend: `https://line.me/R/ti/p/${account}`,
      connect: `https://line.me/R/oaMessage/${account}/?${text}`,
    };
  } catch (error) {
    console.error("公式LINEの情報を取得できませんでした", (error as Error).message);
    return null;
  }
}

export async function isLineOn(userId: string): Promise<boolean> {
  const { data } = await createAdminClient()
    .from("line_links")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();
  return data !== null;
}

export async function removeLine(userId: string): Promise<boolean> {
  const { error } = await createAdminClient().from("line_links").delete().eq("user_id", userId);
  return !error;
}

/** LINEとつないだ人に送る。1人に届かなくても、ほかの人には送る */
export async function sendLine(userIds: string[], notice: Notice): Promise<void> {
  if (!isLineReady() || userIds.length === 0) return;
  const { data, error } = await createAdminClient()
    .from("line_links")
    .select("line_user_id")
    .in("user_id", userIds);
  if (error) throw error;
  // LINEの中の画面ではなく、ログイン済みのブラウザで開く
  const url = new URL(notice.url, siteUrl());
  url.searchParams.set("openExternalBrowser", "1");
  const text = `${notice.title}\n${notice.body}\n${url}`;
  await Promise.all(
    [...new Set(data.map(({ line_user_id }) => line_user_id))].map(async (to) => {
      try {
        await call("/v2/bot/message/push", { to, messages: [{ type: "text", text }] });
      } catch (error) {
        // 429 は、月に送れる数の上限
        console.error("LINEの通知を送れませんでした", (error as Error).message);
      }
    }),
  );
}

async function getLinkedText(userId: string): Promise<string> {
  const { data } = await createAdminClient()
    .from("profiles")
    .select("language")
    .eq("id", userId)
    .maybeSingle();
  return translateFor(data?.language ?? "ja")(
    "BASE ONEとつながりました。これから、通知をLINEでもお届けします。",
  );
}

type LineEvent = {
  type?: string;
  replyToken?: string;
  source?: { type?: string; userId?: string };
  message?: { type?: string; text?: string };
};

/** つなぐための文と、友だちの解除だけを扱う。ほかの文章は、保存も記録も返信もしない */
export async function handleLineEvent(event: LineEvent): Promise<void> {
  const lineUserId = event.source?.type === "user" ? event.source.userId : undefined;
  if (!lineUserId) return;
  const links = createAdminClient().from("line_links");
  if (event.type === "unfollow") {
    const { error } = await links.delete().eq("line_user_id", lineUserId);
    if (error) throw error;
    return;
  }
  if (event.type !== "message" || event.message?.type !== "text") return;
  const code = readLinkMessage(event.message.text ?? "", lineSecret());
  if (!code) return;
  const saved =
    code !== "invalid" &&
    !(
      await links.upsert({
        user_id: code.userId,
        line_user_id: lineUserId,
        created_at: new Date().toISOString(),
      })
    ).error;
  if (!event.replyToken) return;
  await call("/v2/bot/message/reply", {
    replyToken: event.replyToken,
    messages: [
      {
        type: "text",
        text: saved
          ? await getLinkedText(code.userId)
          : "つなげませんでした。アプリの「通知の設定」を開き直して、もう一度送ってください。\n\nCould not connect. Reopen “Notification settings” in the app and send the message again.",
      },
    ],
  });
}
