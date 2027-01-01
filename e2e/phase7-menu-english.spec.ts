import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { admin, createPlayer, createUser, dateFromToday } from "../tests/local-supabase";
import { expectNoSidewaysScroll, login, otherDevice } from "./helpers";

test("AIの下書きをコーチが直して保存すると、英語を選んだ保護者に英語で出る", async ({
  page,
  browser,
  request,
}) => {
  const key = randomUUID().slice(0, 6);
  const [coach, guardian] = await Promise.all([
    createUser("Ken", ["coach"]),
    createUser(`保護${key}`, ["guardian"]),
  ]);
  const name = `小西${key}`;
  const player = await createPlayer(name, { coach, guardian });
  const { data: menu } = await admin
    .from("training_menus")
    .insert({
      name: `軸足ドリル${key}`,
      areas: ["pitching"],
      purpose: "軸足を安定させる",
      instructions: ["立つ", "投げる"],
      created_by: coach.id,
    })
    .select("id")
    .single();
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
    .insert({ assignment_id: assignment!.id, menu_id: menu!.id, position: 0 })
    .select("id")
    .single();

  // 英語がないうちは、英語を選んでも日本語で出る
  const parent = await otherDevice(browser);
  await login(parent, guardian);
  await parent.getByRole("button", { name: "Switch to English" }).click();
  await expect(parent.getByText(`軸足ドリル${key}`)).toBeVisible();

  await page.setViewportSize({ width: 320, height: 640 });
  await login(page, coach);
  await page.goto("/coach/menus");
  await expect(page.getByRole("link", { name: `軸足ドリル${key}` })).toContainText("英語なし");
  await page.goto(`/coach/menus/${menu!.id}`);
  const draft = page.getByRole("button", { name: /^AIで英語/ });
  const purpose = page.getByLabel("目的", { exact: true });
  await purpose.fill("");
  await draft.click();
  await expect(page.getByText("先に、メニュー名・目的・やり方を日本語で")).toBeVisible();

  // 保存前に直した日本語を訳し、選手の名前は伏せて送る
  await purpose.fill(`${name}の軸足を安定させる`);
  await draft.click();
  await expect(page.getByText("下書きを入れました。")).toBeVisible();
  await expect(page.getByLabel("英語のメニュー名")).toHaveValue(`Draft ${key}`);
  await expect(page.getByLabel("英語のやり方")).toHaveValue("Step number 1\nStep number 2");
  const received = (await (await request.get("http://localhost:3101")).json()) as string[];
  const sent = received.find((text) => text.includes(`ドリル${key}`))!;
  expect(sent).toContain("選手の軸足を安定させる");
  expect(sent).not.toContain("小西");
  await expectNoSidewaysScroll(page);
  if (process.env.SHOTS) {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.screenshot({ path: `${process.env.SHOTS}/menu-english.png`, fullPage: true });
  }

  // 保存するまで、保護者の画面は変わらない
  await parent.reload();
  await expect(parent.getByText(`軸足ドリル${key}`)).toBeVisible();

  const save = page.getByRole("button", { name: "変更を保存する" });
  await page.getByLabel("英語の目的").fill("");
  await save.click();
  await expect(page.getByText("英語の目的も入力してください。")).toBeVisible();
  await page.getByLabel("英語の目的").fill("Keep your back leg stable");
  await save.click();
  await expect(page.getByText("メニューを保存しました。")).toBeVisible();
  await expect(page.getByRole("link", { name: `軸足ドリル${key}` })).toContainText(
    `英語：Draft ${key}`,
  );

  await parent.reload();
  await expect(parent.getByText(`Draft ${key}`)).toBeVisible();
  await expect(parent.getByText(`軸足ドリル${key}`)).toHaveCount(0);
  await parent.goto(`/family/menus/${item!.id}`);
  await expect(parent.getByRole("heading", { name: `Draft ${key}` })).toBeVisible();
  await expect(parent.getByText("Keep your back leg stable")).toBeVisible();
  await expect(parent.getByText("Step number 2")).toBeVisible();
  await parent.getByRole("button", { name: "日本語に切り替える" }).click();
  await expect(parent.getByRole("heading", { name: `軸足ドリル${key}` })).toBeVisible();

  // 日本語を選んでいるコーチには、日本語の名前で出す
  await page.goto(`/coach/players/${player}`);
  await expect(page.getByText(`軸足ドリル${key}`).first()).toBeVisible();
  await expect(page.getByText(`Draft ${key}`)).toHaveCount(0);
});

test("AIが失敗しても、自分で入力して登録できる", async ({ page }) => {
  const coach = await createUser("コーチ", ["coach"]);
  await login(page, coach);
  await page.goto("/coach/menus/new");
  await page.getByLabel("メニュー名", { exact: true }).fill(`故障${randomUUID().slice(0, 6)}`);
  await page.getByRole("checkbox", { name: "守備" }).check();
  await page.getByLabel("目的", { exact: true }).fill("目的");
  await page.getByLabel("やり方", { exact: true }).fill("投げる");
  await page.getByRole("button", { name: "AIで英語の下書きを作る" }).click();
  await expect(page.getByText("英語にできませんでした。")).toBeVisible();
  await expect(page.getByLabel("英語のメニュー名")).toHaveValue("");
  await page.getByLabel("英語のメニュー名").fill("Throwing");
  await page.getByLabel("英語の目的").fill("Purpose");
  await page.getByLabel("英語のやり方").fill("Throw");
  await page.getByRole("button", { name: "メニューを登録する" }).click();
  await expect(page.getByText("メニューを保存しました。")).toBeVisible();
});
