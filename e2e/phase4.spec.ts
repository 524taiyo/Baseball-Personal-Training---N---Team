import { randomUUID } from "node:crypto";
import { statSync } from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import {
  admin,
  createPlayer,
  createUser,
  dateFromToday,
  menuIds,
  type TestUser,
} from "../tests/local-supabase";
import { expectNoSidewaysScroll, login, otherDevice } from "./helpers";

const fixture = (name: string) => path.join("e2e", "fixtures", name);
const chooser = (page: Page) => page.getByLabel(/動画を撮る・選ぶ|別の動画にする/);

async function setUp() {
  const [coach, guardian] = await Promise.all([
    createUser("コーチ", ["coach"]),
    createUser("保護者", ["guardian"]),
  ]);
  const name = `選手${randomUUID().slice(0, 6)}`;
  const player = await createPlayer(name, { coach, guardian });
  const [menu] = await menuIds(1);
  const { data: assignment } = await admin
    .from("training_assignments")
    .insert({
      player_id: player,
      coach_id: coach.id,
      start_date: dateFromToday(0),
      end_date: dateFromToday(6),
    })
    .select("id")
    .single();
  const { data: item } = await admin
    .from("training_assignment_items")
    .insert({ assignment_id: assignment!.id, menu_id: menu!, position: 1 })
    .select("id, menu:training_menus (name)")
    .single();
  return { coach, guardian, name, player, menu: menu!, item: item!.id, menuName: item!.menu.name };
}

async function send(page: Page) {
  await chooser(page).setInputFiles(fixture("short.webm"));
  await page.getByRole("button", { name: "この動画を送る" }).click();
  await expect(page.getByText("動画を送りました。")).toBeVisible();
}

async function expectPlayable(page: Page, label: string) {
  await expect
    .poll(() =>
      page
        .getByLabel(label, { exact: true })
        .evaluate((video: HTMLVideoElement) => video.readyState),
    )
    .toBeGreaterThan(0);
}

test("提出した動画にコーチが返信し、最新と前回だけが残る", async ({ page, browser }) => {
  test.setTimeout(60_000);
  const { coach, guardian, name, player, menu, menuName } = await setUp();
  await login(page, guardian);
  await page.getByRole("link", { name: new RegExp(menuName) }).click();
  await expect(page.getByText("提出された動画はまだありません。")).toBeVisible();
  await send(page);
  await expectPlayable(page, "最新の動画");
  await expect(page.getByText("コーチの返信を待っています。")).toBeVisible();
  await expectNoSidewaysScroll(page);

  // コーチは未確認の一覧から開いて返信する
  const coachPage = await otherDevice(browser);
  await login(coachPage, coach);
  await expect(coachPage.getByText("返信を待っている動画")).toBeVisible();
  await coachPage.getByRole("link", { name: new RegExp(`${name}.*${menuName}`) }).click();
  await expectPlayable(coachPage, "最新の動画");
  await coachPage.getByRole("button", { name: "返信を送る" }).click();
  await expect(coachPage.getByText("返信を入力してください。")).toBeVisible();
  await coachPage.getByLabel("最新への返信").fill("軸足が\n安定しています。");
  await coachPage.getByRole("button", { name: "返信を送る" }).click();
  await expect(coachPage.getByText("返信を送りました。")).toBeVisible();
  await expect(coachPage.getByRole("button", { name: "返信を直して送る" })).toBeVisible();
  await coachPage.getByRole("link", { name, exact: true }).click();
  await expect(coachPage.getByText("確認済み")).toBeVisible();
  await coachPage.goto("/coach");
  await expect(coachPage.getByText("担当選手").first()).toBeVisible();
  await expect(coachPage.getByText("返信を待っている動画")).toHaveCount(0);

  // 保護者には印が付き、読むと消える
  await page.goto("/family");
  await page.getByRole("link", { name: `${menuName}の返信を読む` }).click();
  await expect(page.getByText("安定しています。")).toBeVisible();
  await expect
    .poll(async () => {
      const { data } = await admin
        .from("video_submissions")
        .select("feedback_read_at")
        .eq("player_id", player);
      return data![0]!.feedback_read_at;
    })
    .not.toBeNull();
  await page.goto("/family");
  await expect(page.getByRole("heading", { name: `${name}さんの練習` })).toBeVisible();
  await expect(page.getByText("返信が届いています")).toHaveCount(0);

  // 2本目と3本目。古い動画は保存場所からも消え、返信は残る
  await page.getByRole("link", { name: new RegExp(menuName) }).click();
  await send(page);
  await expect(page.getByText("前回", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("残るのは最新と前回の2本です。")).toBeVisible();
  await expectNoSidewaysScroll(page);
  await send(page);
  await expect(page.getByText("以前")).toBeVisible();
  await expect(page.getByText("安定しています。")).toBeVisible();
  await expect
    .poll(
      async () => (await admin.storage.from("submissions").list(`${player}/${menu}`)).data!.length,
    )
    .toBe(2);
  await coachPage.goto(`/coach/players/${player}/videos/${menu}`);
  await expectPlayable(coachPage, "最新の動画");
  await expectPlayable(coachPage, "前回の動画");
  await expectNoSidewaysScroll(coachPage);

  // 間違えて送った動画を消す
  await page.getByRole("button", { name: "この動画を消す" }).first().click();
  await page.getByRole("button", { name: "消す", exact: true }).click();
  await expect(page.getByLabel("前回の動画", { exact: true })).toHaveCount(0);
  await expect
    .poll(
      async () => (await admin.storage.from("submissions").list(`${player}/${menu}`)).data!.length,
    )
    .toBe(1);
  await page.getByRole("link", { name: "練習", exact: true }).click();
  await page.getByRole("link", { name: "動画", exact: true }).click();
  await expect(page.getByRole("link", { name: new RegExp(menuName) })).toBeVisible();
  await expectNoSidewaysScroll(page);
});

test("長すぎる動画と動画以外は送れず、通信が切れても選び直さずに送れる", async ({ page }) => {
  const { guardian, item } = await setUp();
  await login(page, guardian);
  await page.goto(`/family/menus/${item}`);
  await chooser(page).setInputFiles(fixture("long.webm"));
  await expect(page.getByText("10秒以内に短くしてください。")).toBeVisible();
  await expect(page.getByRole("button", { name: "この動画を送る" })).toHaveCount(0);
  await chooser(page).setInputFiles({
    name: "a.png",
    mimeType: "image/png",
    buffer: Buffer.from("x"),
  });
  await expect(page.getByText("この形式は送れません。")).toBeVisible();
  await chooser(page).setInputFiles({
    name: "broken.mp4",
    mimeType: "video/mp4",
    buffer: Buffer.from("x"),
  });
  await expect(page.getByText("この動画を読み取れませんでした。")).toBeVisible();

  await chooser(page).setInputFiles(fixture("short.webm"));
  await page.route("**/storage/v1/object/upload/**", (route) => route.abort());
  await page.getByRole("button", { name: "この動画を送る" }).click();
  await expect(page.getByText("送信できませんでした。")).toBeVisible();
  await page.unroute("**/storage/v1/object/upload/**");
  await page.getByRole("button", { name: "この動画を送る" }).click();
  await expect(page.getByText("動画を送りました。")).toBeVisible();
});

test("関係のない人は動画の画面を開けず、期間が終わると送れない", async ({ page, browser }) => {
  const { guardian, player, menu, item } = await setUp();
  await login(page, guardian);
  await page.goto(`/family/menus/${item}`);
  await send(page);

  const open = async (user: TestUser, url: string) => {
    const device = await otherDevice(browser);
    await login(device, user);
    await device.goto(url);
    return device;
  };
  const otherCoach = await open(
    await createUser("別コーチ", ["coach", "admin"]),
    `/coach/players/${player}/videos/${menu}`,
  );
  await expect(otherCoach.getByText("ページが見つかりません")).toBeVisible();
  // 管理者としては見られるが、返信はできない
  await otherCoach.goto(`/admin/players/${player}/videos/${menu}`);
  await expectPlayable(otherCoach, "最新の動画");
  await expect(otherCoach.getByRole("button", { name: "返信を送る" })).toHaveCount(0);
  const otherGuardian = await open(
    await createUser("別保護者", ["guardian"]),
    `/family/videos/${menu}?player=${player}`,
  );
  await expect(otherGuardian.getByText("ページが見つかりません")).toBeVisible();

  await admin
    .from("training_assignments")
    .update({ start_date: dateFromToday(-10), end_date: dateFromToday(-4) })
    .eq("player_id", player);
  await page.reload();
  await expect(page.getByLabel("最新の動画", { exact: true })).toBeVisible();
  await expect(page.getByText("練習動画を送る")).toHaveCount(0);
});

test("スマホの大きな動画を、送る前に小さくする。小さくできなければ元のまま送る", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const { guardian, player, menu, item } = await setUp();
  const original = statSync(fixture("phone.mov")).size;
  const stored = async () =>
    (await admin.storage.from("submissions").list(`${player}/${menu}`)).data!.map((file) => ({
      name: file.name,
      size: file.metadata!.size as number,
    }));
  await login(page, guardian);
  await page.goto(`/family/menus/${item}`);
  await chooser(page).setInputFiles(fixture("phone.mov"));
  await page.route("**/storage/v1/object/upload/**", (route) => route.abort());
  await page.getByRole("button", { name: "この動画を送る" }).click();
  await expect(page.getByText(/動画を小さくしています/)).toBeVisible();
  await expect(page.getByText("送信できませんでした。")).toBeVisible({ timeout: 40_000 });
  await page.unroute("**/storage/v1/object/upload/**");
  await page.getByRole("button", { name: "この動画を送る" }).click();
  await expect(page.getByText("動画を送りました。")).toBeVisible();
  await expectPlayable(page, "最新の動画");
  const shape = await page
    .getByLabel("最新の動画", { exact: true })
    .evaluate((video: HTMLVideoElement) => [video.videoWidth, video.videoHeight, video.duration]);
  expect(shape.slice(0, 2)).toEqual([720, 1280]);
  expect(shape[2]).toBeCloseTo(2, 0);
  const [small] = await stored();
  expect(small!.name).toMatch(/\.mp4$/);
  expect(small!.size).toBeLessThan(original / 2);
  const file = await admin.storage.from("submissions").download(`${player}/${menu}/${small!.name}`);
  const bytes = Buffer.from(await file.data!.arrayBuffer());
  expect(bytes.includes("GPS-SECRET")).toBe(false);
  expect(bytes.includes("mp4a")).toBe(true); // 音も残る

  await page.addInitScript(() => Reflect.deleteProperty(window, "VideoEncoder"));
  await page.reload();
  await chooser(page).setInputFiles(fixture("phone.mov"));
  await page.getByRole("button", { name: "この動画を送る" }).click();
  await expect(page.getByText("動画を送りました。")).toBeVisible();
  const files = await stored();
  expect(files.find(({ name }) => name !== small!.name)).toMatchObject({ size: original });
});
