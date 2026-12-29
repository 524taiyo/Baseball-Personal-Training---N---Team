import { createHmac } from "node:crypto";
import { expect, test } from "vitest";
import { isFromLine, linkMessage, readLinkMessage } from "./line-code";

const id = "0b2f6c1e-1111-4222-8333-abcdefabcdef";
const now = Date.parse("2026-12-29T00:00:00Z");
const text = linkMessage(id, "秘密", now);

test("本人のアカウントを取り出せる", () => {
  expect(readLinkMessage(text, "秘密", now)).toEqual({ userId: id });
  expect(readLinkMessage(`${text}\n`, "秘密", now + 59 * 60_000)).toEqual({ userId: id });
});

test("期限切れ、作り替え、別の秘密の値は使えない", () => {
  expect(readLinkMessage(text, "秘密", now + 61 * 60_000)).toBe("invalid");
  expect(readLinkMessage(text, "別", now)).toBe("invalid");
  expect(readLinkMessage(text.replace("：", "：A"), "秘密", now)).toBe("invalid");
  const other = linkMessage(id.replace("0b", "0c"), "別", now);
  expect(readLinkMessage(other, "秘密", now)).toBe("invalid");
});

test("ふつうの文章は、つなぐための文として扱わない", () => {
  expect(readLinkMessage("来週休みます", "秘密", now)).toBeNull();
});

test("LINEの署名があるものだけを受け付ける", () => {
  const signature = createHmac("sha256", "秘密").update("{}").digest("base64");
  expect(isFromLine("{}", signature, "秘密")).toBe(true);
  expect(isFromLine("{ }", signature, "秘密")).toBe(false);
  expect(isFromLine("{}", null, "秘密")).toBe(false);
});
