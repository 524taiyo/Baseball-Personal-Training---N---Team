import { createECDH, randomBytes, randomUUID } from "node:crypto";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import ece from "http_ece";
import { admin, createPlayer, createUser } from "../tests/local-supabase";
import { expectNoSidewaysScroll, login, otherDevice } from "./helpers";

type Received = { endpoint: string; authorization: string; encoding: string; body: string };
const fixture = (name: string) => path.join("e2e", "fixtures", name);

/** 本物の配信元にはつながらないので、端末の登録だけを差し替える。暗号の鍵は本物と同じ形 */
async function fakeDevice(page: Page) {
  const key = createECDH("prime256v1");
  key.generateKeys();
  const authSecret = randomBytes(16).toString("base64url");
  const endpoint = `https://web.push.apple.com/${randomUUID()}`;
  await page.context().grantPermissions(["notifications"]);
  await page.addInitScript(
    (subscription) => {
      Notification.requestPermission = async () => "granted";
      PushManager.prototype.getSubscription = async () => null;
      PushManager.prototype.subscribe = async () =>
        ({ toJSON: () => subscription }) as unknown as PushSubscription;
    },
    { endpoint, keys: { p256dh: key.getPublicKey("base64url"), auth: authSecret } },
  );
  const read = async () => {
    const all: Received[] = await (await fetch("http://localhost:3102")).json();
    return all
      .filter((one) => one.endpoint === endpoint)
      .map(({ authorization, encoding, body }) => {
        expect(authorization).toMatch(/^vapid t=.+, k=.+/);
        expect(encoding).toBe("aes128gcm");
        const params = { version: "aes128gcm", privateKey: key, authSecret } as const;
        return JSON.parse(ece.decrypt(Buffer.from(body, "base64"), params).toString()) as {
          title: string;
          body: string;
          url: string;
        };
      });
  };
  return { endpoint, read, titles: async () => (await read()).map(({ title }) => title) };
}

async function turnOn(page: Page) {
  await page.goto("/notifications");
  await page.getByRole("button", { name: "通知を受け取る" }).click();
  await expect(page.getByText("この端末で通知を受け取っています。")).toBeVisible();
}

test("配信・動画・返信・写真・評価を、相手の端末だけに知らせる", async ({ page, browser }) => {
  test.setTimeout(90_000);
  const key = randomUUID().slice(0, 6);
  const [coach, second, outsider, guardian] = await Promise.all([
    createUser(`田中${key}`, ["coach"]),
    createUser(`鈴木${key}`, ["coach"]),
    createUser("担当外", ["coach"]),
    createUser("保護者", ["guardian"]),
  ]);
  const name = `選手${key}`;
  const player = await createPlayer(name, { coach, guardian });
  await admin.from("coach_players").insert({ coach_id: second.id, player_id: player });
  const [c, s, o] = await Promise.all([1, 2, 3].map(() => otherDevice(browser)));
  const devices = await Promise.all([page, c!, s!, o!].map(fakeDevice));
  const [family, tanaka, suzuki, stranger] = devices;
  await login(page, guardian);
  // 案内から設定する
  await expect(page.getByRole("region", { name: "通知の案内" })).toBeVisible();
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/push0.png` });
  await page
    .getByRole("region", { name: "通知の案内" })
    .getByRole("link", { name: "通知を受け取る" })
    .click();
  await expect(page.getByRole("button", { name: "通知を受け取る" })).toBeVisible();
  await expectNoSidewaysScroll(page);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/push1.png` });
  await turnOn(page);
  await page.goto("/family");
  await expect(page.getByRole("region", { name: "通知の案内" })).toHaveCount(0);
  await Promise.all(
    [
      [c!, coach],
      [s!, second],
      [o!, outsider],
    ].map(async ([target, user]) => {
      await login(target as Page, user as typeof coach);
      await turnOn(target as Page);
    }),
  );
  await expect.poll(tanaka!.titles).toEqual(["BASE ONE"]);

  await c!.goto(`/coach/players/${player}/assign`);
  const menu = c!.getByRole("group", { name: "練習メニュー" }).getByRole("checkbox").first();
  await menu.check();
  await c!.getByRole("button", { name: `${name}さんに配信する` }).click();
  await expect(c!.getByText("練習メニューを配信しました。")).toBeVisible();
  await expect
    .poll(async () => (await family!.read()).slice(1))
    .toEqual([
      {
        title: `田中${key}コーチから`,
        body: "メニューの配信がありました。確認してください。",
        url: `/family?player=${player}`,
      },
    ]);

  // 動画は、担当コーチ全員に届く
  await page.goto("/family");
  await page.locator('a[href^="/family/menus/"]').first().click();
  await page.getByLabel(/動画を撮る・選ぶ/).setInputFiles(fixture("short.webm"));
  await page.getByRole("button", { name: "この動画を送る" }).click();
  await expect(page.getByText("動画を送りました。")).toBeVisible();
  const sent = `${name}さんの練習動画が送信されました`;
  await expect.poll(tanaka!.titles).toEqual(["BASE ONE", sent]);
  await expect.poll(suzuki!.titles).toEqual(["BASE ONE", sent]);

  // 返信は最初の1回だけ知らせる
  await c!.goto((await tanaka!.read())[1]!.url);
  for (const text of ["よい動きです。", "書き直した返信です。"]) {
    await c!.getByLabel("最新への返信").fill(text);
    await c!.getByRole("button", { name: /^返信を(直して)?送る$/ }).click();
    await expect(c!.getByText("返信を送りました。")).toBeVisible();
    await c!.reload();
  }
  await expect
    .poll(async () => (await family!.read()).slice(2).map(({ body }) => body))
    .toEqual(["練習動画に返信がありました。"]);
  await page.goto((await family!.read())[2]!.url);
  await expect(page.getByText("書き直した返信です。")).toBeVisible();

  // 写真は、同じ日の2枚目からは知らせない
  await page.goto("/family/photos");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "同意する" }).click();
  await page.getByLabel(/（正面）$/).setInputFiles(fixture("photo.jpg"));
  await page.getByLabel(/（背面）$/).setInputFiles(fixture("photo.jpg"));
  await page.getByRole("button", { name: /^登録する$/ }).click();
  await expect(page.getByText("写真を登録しました。")).toBeVisible();
  const photo = `${name}さんの写真が登録されました`;
  await expect.poll(tanaka!.titles).toEqual(["BASE ONE", sent, photo]);
  await c!.goto((await tanaka!.read())[2]!.url);
  await c!
    .getByLabel(/の評価$/)
    .first()
    .fill("よい姿勢です。");
  await c!.getByRole("button", { name: "評価を保存する" }).first().click();
  await expect
    .poll(async () => (await family!.read()).slice(3).map(({ body }) => body))
    .toEqual(["写真の評価がありました。"]);

  // 連絡は、相手のコーチだけに届く
  await page.goto(`/family/messages/${coach.id}?player=${player}`);
  await page.getByLabel(`田中${key}さんへの連絡`).fill("来週は休みます。");
  await page.getByRole("button", { name: "連絡を送る" }).click();
  await expect(page.getByText("連絡を送りました。")).toBeVisible();
  const message = `${name}さんから新しい連絡があります`;
  await expect.poll(tanaka!.titles).toEqual(["BASE ONE", sent, photo, message]);
  expect(await suzuki!.titles()).toEqual(["BASE ONE", sent, photo]);
  expect(JSON.stringify((await tanaka!.read())[3])).not.toContain("来週は休みます。");
  await c!.goto((await tanaka!.read())[3]!.url);
  await c!.getByLabel(/への連絡$/).fill("分かりました。");
  await c!.getByRole("button", { name: "連絡を送る" }).click();
  await expect
    .poll(async () => (await family!.read())[4])
    .toEqual({
      title: `田中${key}コーチから`,
      body: "新しい連絡があります。",
      url: `/family/messages/${coach.id}?player=${player}`,
    });

  // 担当でないコーチには何も届かず、ログアウトした端末にも届かない
  expect(await stranger!.titles()).toEqual(["BASE ONE"]);
  await s!.getByRole("button", { name: "ログアウト" }).click();
  await expect(s!).toHaveURL(/\/login/);
  const left = await admin.from("push_devices").select("user_id").eq("user_id", second.id);
  expect(left.data).toEqual([]);
  await Promise.all([c, s, o].map((target) => target!.context().close()));
});

test("使えなくなった端末は消え、止めると届かず、別の人のログインで前の人の分が止まる", async ({
  page,
}) => {
  const [first, next] = await Promise.all([
    createUser("コーチ1", ["coach"]),
    createUser("コーチ2", ["coach"]),
  ]);
  await fakeDevice(page);
  await login(page, first);
  await page.getByRole("button", { name: "あとで" }).click();
  await expect(page.getByRole("region", { name: "通知の案内" })).toHaveCount(0);
  await page.getByRole("link", { name: "通知の設定" }).click();
  const count = async (id: string) =>
    (await admin.from("push_devices").select("id").eq("user_id", id)).data!.length;
  await turnOn(page);
  expect(await count(first.id)).toBe(1);
  await page.getByRole("button", { name: "この端末の通知を止める" }).click();
  await expect(page.getByText("この端末では通知を受け取っていません。")).toBeVisible();
  expect(await count(first.id)).toBe(0);

  await admin.from("push_devices").insert({
    user_id: first.id,
    endpoint: `https://web.push.apple.com/gone-${randomUUID()}`,
    p256dh: createECDH("prime256v1").generateKeys("base64url"),
    auth: randomBytes(16).toString("base64url"),
  });
  await turnOn(page);
  await expect.poll(() => count(first.id)).toBe(1);

  // ログアウトせずに期限が切れ、同じ端末で別の人がログインした
  const cookies = await page.context().cookies();
  await page.context().clearCookies();
  await page.context().addCookies(cookies.filter(({ name }) => name === "push_device"));
  await login(page, next);
  expect(await count(first.id)).toBe(0);
});

test("届いた通知を表示し、押すとその画面を開く", async ({ page, context }) => {
  await page.goto("/login");
  const started = context.waitForEvent("serviceworker");
  await page.evaluate(async () => {
    await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
  });
  // 画面のないブラウザでは通知を出せないため、表示の呼び出しを記録して確かめる
  const result = await (
    await started
  ).evaluate(async () => {
    type Shown = { title: string; body: string; url: string };
    type Client = { focus(): Promise<void>; navigate(url: string): Promise<void> };
    const worker = globalThis as unknown as {
      registration: { showNotification: unknown };
      clients: { matchAll: () => Promise<Client[]>; openWindow: (url: string) => Promise<void> };
      dispatchEvent(event: Event): void;
    };
    const shown: Shown[] = [];
    const opened: string[] = [];
    worker.registration.showNotification = async (
      title: string,
      { body, data }: { body: string; data: { url: string } },
    ) => void shown.push({ title, body, url: data.url });
    const waits: Promise<unknown>[] = [];
    const fire = async (type: string, fields: object) => {
      const waitUntil = (wait: Promise<unknown>) => waits.push(wait);
      const event = new Event(type);
      Object.entries({ ...fields, waitUntil }).forEach(([name, value]) =>
        Object.defineProperty(event, name, { value }),
      );
      worker.dispatchEvent(event);
      await Promise.all(waits);
    };
    const notice = { title: "田中コーチから", body: "確認してください。", url: "/family" };
    await fire("push", { data: { json: () => notice } });
    const notification = { close() {}, data: { url: "/family" } };
    worker.clients.openWindow = async (url) => void opened.push(`新しく開く ${url}`);
    worker.clients.matchAll = async () => [];
    await fire("notificationclick", { notification });
    worker.clients.matchAll = async () => [
      { focus: async () => {}, navigate: async (url) => void opened.push(`移る ${url}`) },
    ];
    await fire("notificationclick", { notification });
    return { shown, opened };
  });
  const url = new URL("/family", page.url()).href;
  expect(result).toEqual({
    shown: [{ title: "田中コーチから", body: "確認してください。", url: "/family" }],
    opened: [`新しく開く ${url}`, `移る ${url}`],
  });
});
