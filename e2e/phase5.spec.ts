import { randomUUID } from "node:crypto";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { admin, createPlayer, createUser, dateFromToday, menuIds } from "../tests/local-supabase";
import { login, otherDevice } from "./helpers";

const fixture = (name: string) => path.join("e2e", "fixtures", name);
async function setUp() {
  const [coach, guardian] = await Promise.all([
    createUser("コーチ", ["coach"]),
    createUser("保護者", ["guardian"]),
  ]);
  const name = `選手${randomUUID().slice(0, 6)}`;
  return { coach, guardian, name, player: await createPlayer(name, { coach, guardian }) };
}

test("指導を終了すると動画が消え、再開できる", async ({ page, browser }) => {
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

  const coachPage = await otherDevice(browser);
  await login(coachPage, coach);
  await coachPage.goto(`/coach/players/${player}`);
  await coachPage.getByRole("link", { name: "情報", exact: true }).click();
  await coachPage.getByRole("button", { name: "指導を終了する" }).click();
  await coachPage.getByRole("button", { name: "終了して動画を消す" }).click();
  await expect(coachPage.getByText("動画は消去済みです。")).toBeVisible();
  await expect(coachPage.getByRole("link", { name: "練習メニューを作成する" })).toHaveCount(0);
  expect((await admin.storage.from("submissions").list(`${player}/${menu}`)).data).toHaveLength(0);
  await coachPage.goto("/coach");
  await expect(coachPage.getByText("指導を終了した選手")).toBeVisible();

  await page.goto(`/family/menus/${item!.id}`);
  await expect(page.getByText("送った動画とコーチの返信")).toBeVisible();
  await expect(page.getByText("練習動画を送る")).toHaveCount(0);
  await page.goto("/family");
  await expect(page.getByText("指導は終了しました。")).toBeVisible();

  await coachPage.getByRole("main").getByRole("link", { name }).click();
  await coachPage.getByRole("button", { name: "指導を再開する" }).click();
  await expect(coachPage.getByRole("link", { name: "練習メニューを作成する" })).toBeVisible();
});
