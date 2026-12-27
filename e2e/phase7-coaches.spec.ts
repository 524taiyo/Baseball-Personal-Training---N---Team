import { expect, test } from "@playwright/test";
import { createPlayer, createUser } from "../tests/local-supabase";
import { expectNoSidewaysScroll, login, otherDevice } from "./helpers";

test("管理者が2人目の担当を追加し、2人が同じ期間に配信すると、保護者にコーチごとに見える", async ({
  page,
  browser,
}) => {
  test.setTimeout(60_000);
  const key = crypto.randomUUID().slice(0, 6);
  const [first, second, guardianUser, manager] = await Promise.all([
    createUser(`投球${key}`, ["coach"]),
    createUser(`打撃${key}`, ["coach"]),
    createUser("保護者", ["guardian"]),
    createUser("管理者", ["admin"]),
  ]);
  const player = await createPlayer("選手", { coach: first, guardian: guardianUser });
  const deliver = async (target: typeof page, menu: RegExp) => {
    await target.goto(`/coach/players/${player}/assign`);
    await target.getByRole("checkbox", { name: menu }).check();
  };

  await login(page, manager);
  await page.goto(`/admin/players/${player}`);
  await expect(page.getByText("担当は1人以上必要です。")).toBeVisible();
  await page.getByLabel("追加するコーチ").selectOption({ label: second.name });
  await page.getByRole("button", { name: "担当に追加する" }).click();
  await page.getByRole("button", { name: "追加する", exact: true }).click();
  await expect(page.getByRole("button", { name: "担当から外す" })).toHaveCount(2);
  await expectNoSidewaysScroll(page);

  const a = await otherDevice(browser);
  await login(a, first);
  await deliver(a, /ヒップヒンジ/);
  await a.getByRole("button", { name: "選手さんに配信する" }).click();
  await expect(a.getByText("練習メニューを配信しました。")).toBeVisible();
  await a.goto(`/coach/players/${player}/info`);
  await expect(a.getByText("ほかにも担当コーチがいるため")).toBeVisible();
  await expect(a.getByRole("button", { name: "指導を終了する" })).toHaveCount(0);

  const b = await otherDevice(browser);
  await login(b, second);
  await deliver(b, /フロントランジ/);
  await expect(b.getByRole("heading", { name: "ほかのコーチの配信" })).toBeVisible();
  await expect(b.getByText(`コーチ：${first.name}`)).toBeVisible();
  await expectNoSidewaysScroll(b);
  await b.getByRole("button", { name: "選手さんに配信する" }).click();
  await expect(b.getByText("練習メニューを配信しました。")).toBeVisible();
  // 取り消せるのは自分の配信だけ
  await expect(b.getByText(/^コーチ：/)).toHaveCount(2);
  await expect(b.getByRole("button", { name: "配信を取り消す" })).toHaveCount(1);

  const guardian = await otherDevice(browser);
  await login(guardian, guardianUser);
  for (const { name } of [first, second]) {
    await expect(guardian.getByText(`コーチ：${name}`)).toBeVisible();
  }
  await expect(guardian.getByRole("link", { name: /ヒップヒンジ|フロントランジ/ })).toHaveCount(2);
  await expectNoSidewaysScroll(guardian);
  if (process.env.SHOTS) {
    await guardian.screenshot({ path: `${process.env.SHOTS}/m1.png`, fullPage: true });
    await b.goto(`/coach/players/${player}/assign`);
    await b.screenshot({ path: `${process.env.SHOTS}/m2.png` });
    await page.setViewportSize({ width: 375, height: 812 });
    await page.getByRole("heading", { name: "担当コーチ" }).scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${process.env.SHOTS}/m3.png` });
  }

  await page
    .getByRole("listitem")
    .filter({ hasText: first.name })
    .getByRole("button", { name: "担当から外す" })
    .first()
    .click();
  await page.getByRole("dialog").getByRole("button", { name: "担当から外す" }).click();
  await expect(page.getByText("担当は1人以上必要です。")).toBeVisible();
  await a.goto(`/coach/players/${player}`);
  await expect(a.getByRole("heading", { name: "選手", exact: true })).toHaveCount(0);
  await b.goto(`/coach/players/${player}`);
  await expect(b.getByRole("button", { name: "配信を取り消す" })).toHaveCount(2);
});
