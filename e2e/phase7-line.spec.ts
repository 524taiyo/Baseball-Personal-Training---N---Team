import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { expect, test, type APIRequestContext } from "@playwright/test";
import { admin, createPlayer, createUser } from "../tests/local-supabase";
import { expectNoSidewaysScroll, login, otherDevice } from "./helpers";

type Sent = { path: string; to?: string; replyToken?: string; messages: { text: string }[] };

/** 公式LINEのふりをして、アプリへ知らせる */
async function webhook(request: APIRequestContext, events: object[], secret = "line-secret") {
  const data = JSON.stringify({ destination: "x", events });
  const signature = createHmac("sha256", secret).update(data).digest("base64");
  const response = await request.post("/api/line", {
    data,
    headers: { "Content-Type": "application/json", "x-line-signature": signature },
  });
  return response.status();
}

test("LINEとつなぐと通知がLINEにも届き、止めるか友だちを解除すると届かない", async ({
  page,
  browser,
  request,
}) => {
  test.setTimeout(60_000);
  const key = randomUUID().slice(0, 6);
  const [coach, guardian] = await Promise.all([
    createUser(`田中${key}`, ["coach"]),
    createUser("保護者", ["guardian"]),
  ]);
  const player = await createPlayer(`選手${key}`, { coach, guardian });
  const lineUserId = `U${randomBytes(16).toString("hex")}`;
  const source = { type: "user", userId: lineUserId };
  const say = (text: string, replyToken: string, secret?: string) =>
    webhook(
      request,
      [{ type: "message", replyToken, source, message: { type: "text", text } }],
      secret,
    );
  const all = async () => (await (await fetch("http://localhost:3103/")).json()) as Sent[];
  const pushed = async () =>
    (await all()).filter(({ to }) => to === lineUserId).map(({ messages }) => messages[0]!.text);
  const reply = async (token: string) =>
    (await all()).find(({ replyToken }) => replyToken === token)?.messages[0]!.text;
  const links = async () =>
    (await admin.from("line_links").select("line_user_id").eq("user_id", guardian.id)).data;

  await login(page, guardian);
  await page.goto("/notifications");
  await expect(page.getByRole("link", { name: "友だちに追加する" })).toHaveAttribute(
    "href",
    "https://line.me/R/ti/p/%40test",
  );
  await expectNoSidewaysScroll(page);
  if (process.env.SHOTS) {
    await page.screenshot({ path: `${process.env.SHOTS}/line.png`, fullPage: true });
  }
  const href = await page.getByRole("link", { name: "LINEを開いて送る" }).getAttribute("href");
  const [url, query] = href!.split("?");
  expect(url).toBe("https://line.me/R/oaMessage/%40test/");
  const text = decodeURIComponent(query!);

  // 署名が違う通信は断り、関係のない文章には何もしない
  expect(await say(text, `${key}-forged`, "wrong")).toBe(401);
  expect(await links()).toEqual([]);
  expect(await say("来週休みます", `${key}-talk`)).toBe(200);
  expect(await reply(`${key}-talk`)).toBeUndefined();
  expect(await say(text.replace("：", "：A").slice(0, -1), `${key}-broken`)).toBe(200);
  expect(await reply(`${key}-broken`)).toContain("つなげませんでした");
  expect(await links()).toEqual([]);

  expect(await say(text, `${key}-ok`)).toBe(200);
  expect(await reply(`${key}-ok`)).toContain("つながりました");
  await page.reload();
  await expect(page.getByText("LINEでも通知を受け取っています")).toBeVisible();

  const coachPage = await otherDevice(browser);
  await login(coachPage, coach);
  const send = async (body: string) => {
    await coachPage.goto(`/coach/players/${player}/messages`);
    await coachPage.getByLabel(/への連絡$/).fill(body);
    await coachPage.getByRole("button", { name: "連絡を送る" }).click();
    await expect(coachPage.getByText("連絡を送りました。")).toBeVisible();
  };
  await send("秘密の本文");
  const notice = [
    `田中${key}コーチから`,
    "新しい連絡があります。",
    `https://baseball-personal-training.vercel.app/family/messages/${coach.id}?player=${player}&openExternalBrowser=1`,
  ].join("\n");
  await expect.poll(pushed).toEqual([notice]);

  // 止めた後と、友だちを解除した後は届かない
  await page.getByRole("button", { name: "LINEの通知を止める" }).click();
  await expect(page.getByRole("link", { name: "LINEを開いて送る" })).toBeVisible();
  expect(await links()).toEqual([]);
  await say(text, `${key}-again`);
  expect(await links()).toHaveLength(1);
  expect(await webhook(request, [{ type: "unfollow", source }])).toBe(200);
  expect(await links()).toEqual([]);
  await send("2通目");
  await coachPage.waitForTimeout(1000);
  expect(await pushed()).toEqual([notice]);
  await coachPage.context().close();
});
