import { expect, test, type Page } from "@playwright/test";

const at = (date: string) => new Date(`${date}T10:00:00+09:00`);

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(at("2026-07-01"));
});

async function expectNoSidewaysScroll(page: Page) {
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(extra).toBe(0);
}

async function deliver(page: Page, options: { start?: string; comment?: string } = {}) {
  await page.goto("/coach/players/player-1/assign");
  await page.getByRole("checkbox", { name: /ヒップヒンジ/ }).check();
  await page.getByRole("checkbox", { name: /片ひざ立ちスロー/ }).check();
  if (options.start) await page.getByLabel("開始日").fill(options.start);
  if (options.comment) await page.getByLabel(/コメントを書く/).fill(options.comment);
  await page.getByRole("button", { name: "青空 ツバサさんに配信する" }).click();
}

const delivered = (page: Page) => page.getByText("青空 ツバサさんに練習メニューを配信しました。");

test("コーチが配信し、保護者・選手が確認できる", async ({ page }) => {
  await page.goto("/");
  await expectNoSidewaysScroll(page);
  await page.getByRole("main").getByRole("link", { name: /コーチ.*配信します/ }).click();
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(4);
  await expectNoSidewaysScroll(page);
  await page.getByRole("link", { name: /青空 ツバサ/ }).click();
  await expect(page.getByText("配信中のメニューはありません。")).toBeVisible();
  await page.getByRole("link", { name: "練習メニューを作成する" }).click();

  await expect(page.getByRole("checkbox")).toHaveCount(10);
  const first = page.getByRole("checkbox", { name: /ヒップヒンジ/ });
  await first.check();
  await page.getByRole("checkbox", { name: /片ひざ立ちスロー/ }).check();
  await expect(page.getByText("2件を選択中")).toBeVisible();
  await first.uncheck();
  await expect(page.getByText("1件を選択中")).toBeVisible();
  await first.check();
  await expect(page.getByText("7月1日(水)〜7月7日(火)")).toBeVisible();
  await page.getByRole("radio", { name: "2週間" }).check();
  await expect(page.getByText("7月1日(水)〜7月14日(火)")).toBeVisible();
  await page.getByLabel(/コメントを書く/).fill("ゆっくり、\nていねいに。");
  await expectNoSidewaysScroll(page);
  await page.getByRole("button", { name: "青空 ツバサさんに配信する" }).click();
  await expect(delivered(page)).toBeVisible();
  await expect(page.getByRole("heading", { name: "7月1日(水)〜7月14日(火)" })).toBeVisible();
  await expectNoSidewaysScroll(page);

  await page.getByRole("link", { name: "保護者・選手", exact: true }).click();
  await expect(page.getByRole("heading", { name: "青空 ツバサさんの練習" })).toBeVisible();
  await expect(page.getByText("7月1日(水)〜7月14日(火)")).toBeVisible();
  await expect(page.getByText("ていねいに。")).toBeVisible();
  await page.reload();
  await expect(page.getByText("ていねいに。")).toBeVisible();
  await expectNoSidewaysScroll(page);

  await page.getByRole("link", { name: /ヒップヒンジ/ }).click();
  await expect(page.getByRole("heading", { name: "ヒップヒンジ" })).toBeVisible();
  await expect(page.getByText("股関節から体を曲げ")).toBeVisible();
  await expect(page.getByText("おしりを後ろに引く")).toBeVisible();
  await expect(page.getByText("ていねいに。")).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.getByRole("link", { name: "練習メニュー", exact: true }).click();

  await page.getByRole("link", { name: "星野 ヒカル" }).click();
  await expect(page.getByText("いまの練習メニューはありません")).toBeVisible();
  await expect(page.getByText("ていねいに。")).toBeHidden();
});

test("メニュー未選択では配信できない", async ({ page }) => {
  await page.goto("/coach/players/player-1/assign");
  await page.getByRole("button", { name: /配信する/ }).click();
  await expect(page.getByText("練習メニューを1つ以上選んでください。")).toBeVisible();
  await expect(page.getByRole("checkbox").first()).toBeFocused();
  await page.getByRole("checkbox").first().check();
  await expect(page.getByText("練習メニューを1つ以上選んでください。")).toBeHidden();
});

test("重なる配信を止め、取り消せば配信し直せる", async ({ page, context }) => {
  await deliver(page, { comment: "1回目" });
  await expect(delivered(page)).toBeVisible();
  const family = await context.newPage();
  await family.clock.setFixedTime(at("2026-07-01"));
  await family.goto("/family?player=player-1");
  await expect(family.getByText("1回目")).toBeVisible();

  await deliver(page, { start: "2026-07-07" });
  await expect(page.getByText("7月1日(水)〜7月7日(火)の配信と重なっています")).toBeVisible();

  await page.goto("/coach/players/player-1");
  await page.getByRole("button", { name: "配信を取り消す" }).click();
  await page.getByRole("button", { name: "配信を続ける" }).click();
  await expect(page.getByText("1回目")).toBeVisible();
  await page.getByRole("button", { name: "配信を取り消す" }).click();
  await page.getByRole("button", { name: "取り消す", exact: true }).click();
  await expect(page.getByText("配信を取り消しました。")).toBeVisible();
  // 別タブで開いたままの保護者側からも消える
  await expect(family.getByText("いまの練習メニューはありません")).toBeVisible();

  await deliver(page, { comment: "2回目" });
  await expect(delivered(page)).toBeVisible();
  await expect(family.getByText("2回目")).toBeVisible();
});

test("開始前は予定、期間中は表示、終了後は非表示になる", async ({ page }) => {
  await deliver(page, { start: "2026-07-03", comment: "予定の配信" });
  await expect(delivered(page)).toBeVisible();
  await page.goto("/family?player=player-1");
  await expect(page.getByText("7月3日(金)から、新しいメニューが2つ始まります。")).toBeVisible();
  await expect(page.getByText("予定の配信")).toBeHidden();

  for (const [date, visible] of [
    ["2026-07-03", true],
    ["2026-07-09", true],
    ["2026-07-10", false],
  ] as const) {
    await page.clock.setFixedTime(at(date));
    await page.reload();
    await expect(page.getByRole("heading", { name: /^いまの練習メニュー/ })).toBeVisible();
    await expect(page.getByText("予定の配信")).toBeVisible({ visible });
  }
});

test("壊れた保存データから復旧できる", async ({ page }) => {
  await page.goto("/family");
  await page.evaluate(() => localStorage.setItem("baseball-training/assignments/v1", "{"));
  await page.reload();
  await expect(page.getByText("配信データを読み込めませんでした")).toBeVisible();
  await page.getByRole("button", { name: "保存データを消去する" }).click();
  await expect(page.getByText("いまの練習メニューはありません")).toBeVisible();
});

test("存在しない選手はページなしと表示する", async ({ page }) => {
  await page.goto("/coach/players/unknown");
  await expect(page.getByText("ページが見つかりません")).toBeVisible();
});
