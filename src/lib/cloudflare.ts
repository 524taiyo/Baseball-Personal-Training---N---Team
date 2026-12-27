import "server-only";
import { requireEnv } from "@/lib/env";

/** Cloudflare Workers AI を呼ぶ。送った内容は例外にも含めない */
export async function callCloudflare(path: string, body: object, timeoutMs: number) {
  const base =
    process.env.CLOUDFLARE_AI_URL ??
    `https://api.cloudflare.com/client/v4/accounts/${requireEnv("CLOUDFLARE_ACCOUNT_ID")}/ai`;
  const response = await fetch(`${base}/${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${requireEnv("CLOUDFLARE_API_TOKEN")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Cloudflareの応答 ${response.status}`);
  return (await response.json()) as unknown;
}
