import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { admin, createPlayer, createUser, dateFromToday, menuIds } from "../tests/local-supabase";
import { expectNoSidewaysScroll, login, otherDevice } from "./helpers";

test("球速と体重の折れ線グラフを保護者とコーチが見て、記録を付けて消せる", async ({
  page,
  browser,
}) => {
  const [coach, guardian] = await Promise.all([
    createUser("コーチ", ["coach"]),
    createUser("保護者", ["guardian"]),
  ]);
  const player = await createPlayer(`選手${randomUUID().slice(0, 6)}`, { coach, guardian });
  const { error } = await admin.from("player_measurements").insert(
    [80, 82.5, 84, 85, 86, 88].map((speed, index) => ({
      player_id: player,
      measured_on: dateFromToday((index - 6) * 14),
      current_speed_kmh: speed,
      weight_kg: 39 + index / 2,
    })),
  );
  expect(error).toBeNull();
  const c = await otherDevice(browser);
  await Promise.all([login(page, guardian), login(c, coach)]);
  await Promise.all([page.goto("/family"), c.goto(`/coach/players/${player}`)]);

  for (const target of [page, c]) {
    const speeds = target.getByRole("list", { name: "グラフの記録" }).getByRole("listitem");
    await expect(speeds).toHaveCount(6);
    await expect(speeds.last()).toContainText("球速 90 km/h、体重 42 kg");
    await expect(target.getByText("最初の記録から +10 km/h")).toBeVisible();
    await expect(target.getByText("最初の記録から +3 kg")).toBeVisible();
    await expect(target.getByText("球速の目標 100 km/h")).toBeVisible();
    await target.setViewportSize({ width: 320, height: 640 });
    await expectNoSidewaysScroll(target);
    await target.getByText("すべての記録を見る（7件）").click();
    await expectNoSidewaysScroll(target);
    await target.setViewportSize({ width: 375, height: 812 });
  }

  // 保護者が付けた記録は、コーチにも出る
  await page.getByText("今日の記録を付ける").click();
  await page.getByLabel("球速（km/h）").fill("９２．５");
  await page.getByLabel("体重（kg）").fill("");
  await page.getByRole("button", { name: "記録する" }).click();
  await expect(page.getByText("体重を入力してください。")).toBeVisible();
  await page.getByLabel("体重（kg）").fill("42.5");
  await page.getByRole("button", { name: "記録する" }).click();
  await expect(page.getByText("記録しました。")).toBeVisible();
  const speeds = page.getByRole("list", { name: "グラフの記録" }).getByRole("listitem");
  await expect(speeds.last()).toContainText("92.5");
  if (process.env.SHOTS) {
    await page.reload();
    await page
      .getByRole("region", { name: "球速と体重の記録" })
      .screenshot({ path: `${process.env.SHOTS}/growth.png` });
  }
  await c.reload();
  await expect(
    c.getByRole("list", { name: "グラフの記録" }).getByRole("listitem").last(),
  ).toContainText("92.5");
  await c.getByText("すべての記録を見る（7件）").click();
  await c.getByRole("button", { name: "消す", exact: true }).last().click();
  await c.getByRole("button", { name: "記録を消す" }).click();
  await expect(c.getByText("すべての記録を見る（6件）")).toBeVisible();
  await c.context().close();
});

test("前回と同じ内容を入れて、次の期間に配信できる", async ({ page }) => {
  const coach = await createUser("コーチ", ["coach"]);
  const player = await createPlayer(`選手${randomUUID().slice(0, 6)}`, { coach });
  await login(page, coach);
  await page.goto(`/coach/players/${player}/assign`);
  await expect(page.getByRole("button", { name: "ログアウト" })).toBeVisible();
  await expect(page.getByRole("button", { name: "前回と同じ内容にする" })).toHaveCount(0);

  const { data } = await admin
    .from("training_assignments")
    .insert({
      player_id: player,
      coach_id: coach.id,
      start_date: dateFromToday(-2),
      end_date: dateFromToday(4),
      comment: "ゆっくり。",
    })
    .select("id")
    .single();
  const menus = await menuIds(2);
  await admin
    .from("training_assignment_items")
    .insert(menus.map((menu_id, position) => ({ assignment_id: data!.id, menu_id, position })));
  await page.reload();
  await page.getByRole("button", { name: "前回と同じ内容にする" }).click();
  await expect(page.getByText("前回の2件を選び、")).toBeVisible();
  await expect(page.getByLabel("開始日")).toHaveValue(dateFromToday(5));
  await expect(page.getByLabel(/コメントを書く/)).toHaveValue("ゆっくり。");
  await expectNoSidewaysScroll(page);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/copy.png` });
  await page.getByRole("button", { name: /に配信する$/ }).click();
  await expect(page.getByText(/練習メニューを配信しました。/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "配信予定のメニュー" })).toBeVisible();
});

test("ログアウトは、確かめてから行う", async ({ page }) => {
  await login(page, await createUser("コーチ", ["coach"]));
  await page.getByRole("button", { name: "ログアウト" }).click();
  await expect(page.getByRole("heading", { name: "ログアウトしますか？" })).toBeVisible();
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/logout.png` });
  await page.getByRole("button", { name: "このまま使う" }).click();
  await page.goto("/coach");
  await expect(page.getByRole("heading", { name: "担当選手" })).toBeVisible();
  await page.getByRole("button", { name: "ログアウト" }).click();
  await page.getByRole("button", { name: "ログアウトする" }).click();
  await expect(page).toHaveURL(/\/login/);
});
