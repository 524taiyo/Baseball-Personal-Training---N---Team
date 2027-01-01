import { randomUUID } from "node:crypto";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { admin, createPlayer, createUser, dateFromToday, menuIds } from "../tests/local-supabase";
import { expectNoSidewaysScroll, login, otherDevice } from "./helpers";

const fixture = (name: string) => path.join("e2e", "fixtures", name);
const picker = (page: Page, angle: string) =>
  page.getByLabel(new RegExp(`^(撮る・選ぶ|変える)（${angle}）$`));
const files = async (player: string) => (await admin.storage.from("photos").list(player)).data!;

async function setUp() {
  const [coach, guardian] = await Promise.all([
    createUser("コーチ", ["coach"]),
    createUser("保護者", ["guardian"]),
  ]);
  const name = `選手${randomUUID().slice(0, 6)}`;
  return { coach, guardian, name, player: await createPlayer(name, { coach, guardian }) };
}

async function agree(page: Page) {
  await expect(page.getByRole("button", { name: "同意する" })).toBeDisabled();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "同意する" }).click();
  await expect(page.getByRole("heading", { name: "写真を登録する" })).toBeVisible();
}

async function register(page: Page, takenOn: string, shots: string[]) {
  await page.getByLabel("撮影日").fill(takenOn);
  for (const angle of shots) {
    await picker(page, angle).setInputFiles(fixture("photo.jpg"));
    await expect(page.getByAltText(`選んだ${angle}の写真`)).toBeVisible();
  }
  await page.getByRole("button", { name: "登録する", exact: true }).click();
  await expect(page.getByText("写真を登録しました。")).toBeVisible();
}

test("同意してから写真を登録し、コーチが比べて評価する。取り消すと写真が消える", async ({
  page,
  browser,
}) => {
  test.setTimeout(60_000);
  const { coach, guardian, name, player } = await setUp();
  const coachPage = await otherDevice(browser);
  await login(coachPage, coach);
  await coachPage.goto(`/coach/players/${player}/photos`);
  await expect(coachPage.getByText("保護者の同意がまだありません")).toBeVisible();

  await login(page, guardian);
  await page.getByRole("link", { name: "写真", exact: true }).click();
  await expectNoSidewaysScroll(page);
  await agree(page);
  await page.getByRole("button", { name: "登録する", exact: true }).click();
  await expect(page.getByText("写真を1枚以上選んでください。")).toBeVisible();
  await picker(page, "横").setInputFiles(fixture("short.webm"));
  await expect(page.getByText("横：写真ではないため登録できません。")).toBeVisible();
  await picker(page, "横").setInputFiles({
    name: "a.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from("x"),
  });
  await expect(page.getByText("横：この写真を読み取れませんでした。")).toBeVisible();

  await register(page, dateFromToday(-30), ["正面", "横", "背面"]);
  await register(page, dateFromToday(0), ["正面"]);
  // 同じ日の同じ向きは置き換わる
  await register(page, dateFromToday(0), ["正面"]);
  await expect.poll(async () => (await files(player)).length).toBe(4);
  for (const { name: file } of await files(player)) {
    const { data } = await admin.storage.from("photos").download(`${player}/${file}`);
    expect(Buffer.from(await data!.arrayBuffer()).includes("GPS-SECRET-PLACE")).toBe(false);
  }
  await expectNoSidewaysScroll(page);

  await coachPage.goto(`/coach/players/${player}`);
  await coachPage.getByRole("link", { name: "写真", exact: true }).click();
  await expect(coachPage.getByRole("heading", { name: "並べて比べる" })).toBeVisible();
  await expect(coachPage.getByLabel("左")).not.toHaveValue(
    await coachPage.getByLabel("右").inputValue(),
  );
  const shown = coachPage.getByAltText(/の正面$/).first();
  await expect
    .poll(() => shown.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);
  await coachPage.getByLabel("左").selectOption({ index: 0 });
  await coachPage.getByLabel("右").selectOption({ index: 1 });
  await coachPage.getByRole("button", { name: "この2日を比べる" }).click();
  await expect(coachPage).toHaveURL(/left=.+&right=.+/);
  await expect(coachPage.getByLabel("右").locator("option:checked")).toHaveText(
    await coachPage.getByLabel("右").locator("option").nth(1).innerText(),
  );
  await coachPage.getByRole("button", { name: "評価を保存する" }).first().click();
  await expect(coachPage.getByText("評価を入力してください。")).toBeVisible();
  await coachPage
    .getByLabel(/の評価$/)
    .first()
    .fill("姿勢がよくなりました。");
  await coachPage.getByRole("button", { name: "評価を保存する" }).first().click();
  await expect(coachPage.getByText("評価を保存しました。")).toBeVisible();
  await expectNoSidewaysScroll(coachPage);

  await page.reload();
  await expect(page.getByText("姿勢がよくなりました。")).toBeVisible();
  await page.getByRole("button", { name: "この日の写真を消す" }).last().click();
  await page.getByRole("button", { name: "消す", exact: true }).click();
  await expect(page.getByRole("heading", { name: "並べて比べる" })).toHaveCount(0);
  await expect.poll(async () => (await files(player)).length).toBe(1);

  await page.getByText("説明文を読み返す").click();
  await expect(page.getByText("何のために使うか")).toBeVisible();
  await page.getByRole("button", { name: "同意を取り消す" }).click();
  await page.getByRole("button", { name: "取り消して写真を消す" }).click();
  await expect(page.getByRole("heading", { name: "写真を登録する前に" })).toBeVisible();
  await expect(page.getByText("姿勢がよくなりました。")).toBeVisible();
  await expect(page.getByText("写真は消去済みです。")).toBeVisible();
  expect(await files(player)).toHaveLength(0);
  expect(name).toBeTruthy();
});

test("通信が切れても選び直さずに登録でき、関係のない人は写真を開けない", async ({
  page,
  browser,
}) => {
  const { guardian, player } = await setUp();
  await login(page, guardian);
  await page.goto("/family/photos");
  await agree(page);
  await picker(page, "正面").setInputFiles(fixture("photo.jpg"));
  await expect(page.getByAltText("選んだ正面の写真")).toBeVisible();
  await page.route("**/family/photos**", (route) =>
    route.request().method() === "POST" ? route.abort() : route.continue(),
  );
  await page.getByRole("button", { name: "登録する", exact: true }).click();
  await expect(page.getByText("登録できませんでした。")).toBeVisible();
  await page.unroute("**/family/photos**");
  await page.getByRole("button", { name: "登録する", exact: true }).click();
  await expect(page.getByText("写真を登録しました。")).toBeVisible();

  const device = await otherDevice(browser);
  await login(device, await createUser("別コーチ兼管理者", ["coach", "admin"]));
  await device.goto(`/coach/players/${player}/photos`);
  await expect(device.getByText("ページが見つかりません")).toBeVisible();
  await device.goto(`/admin/players/${player}`);
  await expect(device.getByText("提出された動画", { exact: true })).toBeVisible();
  await expect(device.locator("img")).toHaveCount(0);
});

test("指導を終了すると写真と動画が消え、再開できる", async ({ page, browser }) => {
  test.setTimeout(60_000);
  const { coach, guardian, name, player } = await setUp();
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
    .select("id")
    .single();
  await login(page, guardian);
  await page.goto(`/family/menus/${item!.id}`);
  await page.getByLabel("動画を撮る・選ぶ").setInputFiles(fixture("short.webm"));
  await page.getByRole("button", { name: "この動画を送る" }).click();
  await expect(page.getByText("動画を送りました。")).toBeVisible();
  await page.goto("/family/photos");
  await agree(page);
  await register(page, dateFromToday(0), ["正面"]);

  const coachPage = await otherDevice(browser);
  await login(coachPage, coach);
  await coachPage.goto(`/coach/players/${player}`);
  await coachPage.getByRole("link", { name: "情報", exact: true }).click();
  await coachPage.getByRole("button", { name: "指導を終了する" }).click();
  await coachPage.getByRole("button", { name: "終了して写真と動画を消す" }).click();
  await expect(coachPage.getByText("写真と動画は消去済みです。")).toBeVisible();
  await expect(coachPage.getByRole("link", { name: "練習メニューを作成する" })).toHaveCount(0);
  expect(await files(player)).toHaveLength(0);
  expect((await admin.storage.from("submissions").list(`${player}/${menu}`)).data).toHaveLength(0);
  await coachPage.goto("/coach");
  await expect(coachPage.getByText("指導を終了した選手")).toBeVisible();

  await page.goto(`/family/menus/${item!.id}`);
  await expect(page.getByText("送った動画とコーチの返信")).toBeVisible();
  await expect(page.getByText("練習動画を送る")).toHaveCount(0);
  await page.goto("/family/photos");
  await expect(page.getByText("指導は終了しました。")).toBeVisible();
  await expect(page.getByRole("button", { name: "同意する" })).toHaveCount(0);

  await coachPage.getByRole("main").getByRole("link", { name }).click();
  await coachPage.getByRole("button", { name: "指導を再開する" }).click();
  await expect(coachPage.getByRole("link", { name: "練習メニューを作成する" })).toBeVisible();
});
