import { createHmac, timingSafeEqual } from "node:crypto";

const VALID_SECONDS = 60 * 60;
const PREFIX = "BASE ONEとつなぐ：";
const MAC_BYTES = 16;

const mac = (data: Buffer | string, secret: string) => createHmac("sha256", secret).update(data);
const sign = (payload: Buffer, secret: string) =>
  mac(Buffer.concat([Buffer.from("line-link:"), payload]), secret)
    .digest()
    .subarray(0, MAC_BYTES);

/** 本人がLINEで送る文。どのアカウントかと期限を入れて署名するので、作り替えられない */
export function linkMessage(userId: string, secret: string, now = Date.now()): string {
  const payload = Buffer.alloc(20);
  Buffer.from(userId.replaceAll("-", ""), "hex").copy(payload);
  payload.writeUInt32BE(Math.floor(now / 1000) + VALID_SECONDS, 16);
  return PREFIX + Buffer.concat([payload, sign(payload, secret)]).toString("base64url");
}

/** つなぐための文でなければ null。期限切れや作り替えは "invalid" */
export function readLinkMessage(
  text: string,
  secret: string,
  now = Date.now(),
): { userId: string } | "invalid" | null {
  if (!text.startsWith(PREFIX)) return null;
  const code = Buffer.from(text.slice(PREFIX.length).trim(), "base64url");
  if (code.length !== 20 + MAC_BYTES) return "invalid";
  const payload = code.subarray(0, 20);
  if (!timingSafeEqual(code.subarray(20), sign(payload, secret))) return "invalid";
  if (payload.readUInt32BE(16) * 1000 < now) return "invalid";
  const hex = payload.toString("hex", 0, 16);
  return { userId: hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5") };
}

/** LINEから届いた通信かを、署名で確かめる */
export function isFromLine(body: string, signature: string | null, secret: string): boolean {
  const expected = mac(body, secret).digest();
  const actual = Buffer.from(signature ?? "", "base64");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
