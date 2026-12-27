import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { admin, createPlayer, createUser } from "../tests/local-supabase";
import { expectNoSidewaysScroll, login } from "./helpers";

test("管理者が、頼まれた選手の情報をすべて消す", async ({ page }) => {
  const [manager, coach, guardian] = await Promise.all([
    createUser("管理者", ["admin"]),
    createUser("コーチ", ["coach"]),
    createUser("保護者", ["guardian"]),
  ]);
  const name = `削除${randomUUID().slice(0, 6)}`;
  const player = await createPlayer(name, { coach, guardian });
  const { data: menu } = await admin.from("training_menus").select("id").limit(1).single();
  const files = [
    ["photos", `${player}/${randomUUID()}.jpg`, "image/jpeg"],
    ["submissions", `${player}/${menu!.id}/${randomUUID()}.mp4`, "video/mp4"],
  ] as const;
  for (const [bucket, path, type] of files) {
    const { error } = await admin.storage.from(bucket).upload(path, new Blob(["x"], { type }));
    expect(error).toBeNull();
  }

  await login(page, manager);
  await page.goto(`/admin/players/${player}`);
  await expectNoSidewaysScroll(page);
  await page.getByRole("button", { name: "この選手の情報をすべて消す" }).click();
  await page.getByRole("button", { name: "やめる" }).click();
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  await page.getByRole("button", { name: "この選手の情報をすべて消す" }).click();
  await page.getByRole("button", { name: "すべて消す", exact: true }).click();
  await expect(page.getByText("選手の情報をすべて消しました。")).toBeVisible();
  await expect(page.getByRole("link", { name })).toHaveCount(0);

  expect((await admin.from("players").select("id").eq("id", player)).data).toEqual([]);
  for (const [bucket, path] of files) {
    const { data } = await admin.storage.from(bucket).list(path.slice(0, path.lastIndexOf("/")));
    expect(data).toEqual([]);
  }
  expect((await admin.auth.admin.getUserById(guardian.id)).data.user).toBeNull();
});

test("管理者が、担当コーチを選んで名前だけで登録する", async ({ page }) => {
  const [manager, coach] = await Promise.all([
    createUser("管理者", ["admin"]),
    createUser(`コーチ${randomUUID().slice(0, 6)}`, ["coach"]),
  ]);
  const name = `登録${randomUUID().slice(0, 6)}`;
  await login(page, manager);
  // 上の帯と盤面の間に、すき間がない
  const [header, board] = await Promise.all([
    page.locator(".site-header").boundingBox(),
    page.locator(".board").first().boundingBox(),
  ]);
  expect(board!.y).toBeCloseTo(header!.y + header!.height, 0);
  await page.getByRole("link", { name: "選手を登録する" }).click();
  await page.getByLabel("氏名").fill(name);
  await page.getByLabel("担当コーチ").selectOption(coach.name);
  await page.getByRole("button", { name: "選手を登録する" }).click();
  await expect(page.getByText("分野を1つ以上選んでください。")).toBeVisible();
  await expect(page.getByLabel("氏名")).toHaveValue(name);
  await page.getByRole("checkbox", { name: "守備" }).check();
  await page.getByRole("button", { name: "選手を登録する" }).click();
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  await expect(page.getByText("保護者の同意待ちです。")).toBeVisible();
  await expect(page.getByText("分野：守備")).toBeVisible();
  await expect(page.getByRole("button", { name: "保護者の招待リンクを発行する" })).toBeVisible();
});

test("通信が切れても、案内が出て入力が残る", async ({ page, context }) => {
  const [coach, guardian] = await Promise.all([
    createUser("コーチ", ["coach"]),
    createUser("保護者", ["guardian"]),
  ]);
  const player = await createPlayer("通信の選手", { coach, guardian });
  const failed = page.getByText("通信できませんでした。");
  await login(page, coach);

  await page.goto(`/coach/players/${player}/edit`);
  await page.getByLabel("身長").fill("160");
  await context.setOffline(true);
  await page.getByRole("button", { name: "変更を保存する" }).click();
  await expect(failed).toBeVisible();
  await expect(page.getByLabel("身長")).toHaveValue("160");
  await context.setOffline(false);
  await page.getByRole("button", { name: "変更を保存する" }).click();
  await expect(page.getByText("160 cm")).toBeVisible();

  await page.getByRole("link", { name: "練習", exact: true }).click();
  await page.getByRole("link", { name: "練習メニューを作成する" }).click();
  await page.getByRole("checkbox", { name: /ヒップヒンジ/ }).check();
  await page.getByLabel(/コメントを書く/).fill("ていねいに");
  await context.setOffline(true);
  await page.getByRole("button", { name: /に配信する/ }).click();
  await expect(failed).toBeVisible();
  await expect(page.getByLabel(/コメントを書く/)).toHaveValue("ていねいに");
  await context.setOffline(false);
  await page.getByRole("button", { name: /に配信する/ }).click();
  await expect(page.getByText("練習メニューを配信しました。")).toBeVisible();
});

test("ログイン前でも、ホーム画面用の情報とアイコンを読める", async ({ request }) => {
  const response = await request.get("/manifest.webmanifest");
  const manifest = (await response.json()) as { display: string; icons: { src: string }[] };
  expect(manifest.display).toBe("standalone");
  for (const path of [...manifest.icons.map(({ src }) => src), "/icon.png", "/apple-icon.png"]) {
    const icon = await request.get(path);
    expect(icon.headers()["content-type"], path).toBe("image/png");
  }
  const page = await request.get("/login");
  expect(page.headers()["x-frame-options"]).toBe("DENY");
  expect(await page.text()).toContain("noindex");
});

test("使い方は自分の役割の分だけが並び、押すと手順と画像が出る", async ({ page }) => {
  await page.goto("/guide");
  await expect(page).toHaveURL(/\/login\?next=/);
  await login(page, await createUser("保護者", ["guardian"]));
  await page.getByRole("link", { name: "使い方" }).click();
  await expect(page.getByRole("heading", { name: "保護者・選手" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "はじめの設定" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /コーチ|管理者/ })).toHaveCount(0);

  await page.getByText("練習の動画を送る").click();
  const image = page.getByAltText("手順1の画面").filter({ visible: true });
  await expect
    .poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth))
    .toBeGreaterThan(0);
  await page.getByText("ホーム画面に追加する（iPhone）").click();
  await expect(page.getByRole("img", { name: "共有ボタンの絵" })).toBeVisible();
  await expectNoSidewaysScroll(page);
});
