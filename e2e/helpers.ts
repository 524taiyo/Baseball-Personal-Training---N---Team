import { randomUUID } from "node:crypto";
import { expect, type Browser, type Page } from "@playwright/test";
import { PASSWORD } from "../tests/local-supabase";

export async function login(page: Page, user: { email: string }, password = PASSWORD) {
  await page.goto("/login");
  await page.getByLabel("メールアドレス").fill(user.email);
  await page.getByLabel("パスワード").fill(password);
  await page.getByRole("button", { name: "ログインする" }).click();
  await expect(page.getByRole("button", { name: "ログアウト" })).toBeVisible();
}

export async function logout(page: Page) {
  await page.getByRole("button", { name: "ログアウト" }).click();
  await page.getByRole("button", { name: "ログアウトする" }).click();
  await expect(page).toHaveURL(/\/login/);
}

export async function register(page: Page, link: string, name: string) {
  const email = `${randomUUID()}@example.com`;
  await page.goto(link);
  await page.getByLabel("お名前").fill(name);
  await page.getByLabel("メールアドレス").fill(email);
  await page.getByLabel("新しいパスワード").fill(PASSWORD);
  await page.getByRole("button", { name: "アカウントを作成する" }).click();
  await expect(page.getByRole("button", { name: "ログアウト" })).toBeVisible();
  return { email };
}

/** 別の端末を想定した、Cookieを共有しない画面 */
export async function otherDevice(browser: Browser) {
  return (
    await browser.newContext({ viewport: { width: 375, height: 812 }, locale: "ja-JP" })
  ).newPage();
}

export async function expectNoSidewaysScroll(page: Page) {
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(extra).toBe(0);
}
