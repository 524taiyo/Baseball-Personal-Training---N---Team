import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import {
  admin,
  createPlayer,
  createUser,
  dateFromToday,
  newToken,
  PASSWORD,
  type TestUser,
} from "../tests/local-supabase";
import { expectNoSidewaysScroll, login, otherDevice } from "./helpers";

const switchTo = (page: Page, lang: "ja" | "en") =>
  page
    .getByRole("button", { name: lang === "en" ? "Switch to English" : "日本語に切り替える" })
    .click();

/** 画面の文と、読み上げ用の名前に、日本語が残っていないこと。残った文をそのまま返す */
async function leftInJapanese(page: Page) {
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByText("Loading…")).toHaveCount(0);
  return page.evaluate(() => {
    // 「日本語に切り替える」のボタンと、読み込みの途中に残る見えない部品は除く
    const own = '[lang="ja"], [hidden]';
    const texts: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const parent = walker.currentNode.parentElement!;
      if (!parent.closest(`script, style, ${own}`)) texts.push(walker.currentNode.textContent!);
    }
    for (const element of document.querySelectorAll(
      "[aria-label], [title], [alt], [placeholder]",
    )) {
      if (element.closest(own)) continue;
      for (const name of ["aria-label", "title", "alt", "placeholder"]) {
        texts.push(element.getAttribute(name) ?? "");
      }
    }
    return texts.filter((text) => /[ぁ-んァ-ヶ一-龠]/.test(text));
  });
}

async function check(page: Page, url?: string) {
  if (url) await page.goto(url);
  expect(await leftInJapanese(page), page.url()).toEqual([]);
  await expectNoSidewaysScroll(page);
}

async function loginInEnglish(page: Page, user: TestUser) {
  await page.goto("/login");
  await switchTo(page, "en");
  await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();
  await check(page);
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("The email or password does not match.")).toBeVisible();
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();
}

const languageOf = async ({ id }: TestUser) =>
  (await admin.from("profiles").select("language").eq("id", id).single()).data?.language;

test("保護者は、ログインから動画の送信まで英語で使える", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const drill = `Towel ${Date.now()}`;
  const [coach, guardian] = await Promise.all([
    createUser("Ken", ["coach"]),
    createUser("Parent", ["guardian"]),
  ]);
  const player = await createPlayer("Alex", { coach, guardian });
  const { data: menu } = await admin
    .from("training_menus")
    .insert({
      name: drill,
      areas: ["pitching", "conditioning"],
      purpose: "Smooth arm action",
      instructions: ["Hold a towel", "Swing it"],
    })
    .select("id")
    .single();
  const assign = async (from: number) => {
    const { data } = await admin
      .from("training_assignments")
      .insert({
        player_id: player,
        coach_id: coach.id,
        start_date: dateFromToday(from),
        end_date: dateFromToday(from + 6),
        comment: "Slowly",
      })
      .select("id")
      .single();
    const { data: item } = await admin
      .from("training_assignment_items")
      .insert({ assignment_id: data!.id, menu_id: menu!.id, position: 0 })
      .select("id")
      .single();
    return item!.id;
  };
  const [item] = await Promise.all([assign(-1), assign(7), assign(-10)]);
  await admin
    .from("player_issues")
    .insert({ player_id: player, category: "technical", description: "Opens too early" });

  await page.setViewportSize({ width: 320, height: 640 });
  await loginInEnglish(page, guardian);
  expect(await languageOf(guardian)).toBe("en");

  // 動画を送る
  await check(page, `/family/menus/${item}`);
  const file = page.getByLabel("Record or choose a video");
  await file.setInputFiles({ name: "a.txt", mimeType: "text/plain", buffer: Buffer.from("a") });
  await expect(page.getByText("This file type cannot be sent.")).toBeVisible();
  for (const count of [1, 2]) {
    await file.setInputFiles(path.join("e2e", "fixtures", "guide.webm"));
    await page.getByRole("button", { name: "Send this video" }).click();
    await expect(page.getByText("Video sent.")).toBeVisible();
    await expect(page.getByText("Waiting for your coach’s reply.")).toHaveCount(count);
  }
  await expect(page.getByText("Only the latest and previous videos are kept.")).toBeVisible();
  await check(page);

  // コーチの画面は日本語のまま。返信と連絡は、英語の通知になる
  const c = await otherDevice(browser);
  await login(c, coach);
  await expect(c.getByRole("button", { name: "Switch to English" })).toHaveCount(0);
  await c.goto(`/coach/players/${player}/videos/${menu!.id}`);
  await c.getByLabel("最新への返信").fill("Nice");
  await c.getByRole("button", { name: "返信を送る" }).first().click();
  await expect(c.getByText("返信を送りました。")).toBeVisible();
  await c.goto(`/coach/players/${player}/messages`);
  await c.getByLabel(/への連絡/).fill("Hello");
  await c.getByRole("button", { name: "連絡を送る" }).click();
  await expect(c.getByText("連絡を送りました。")).toBeVisible();
  await expect
    .poll(async () => {
      const { data } = await admin.from("notices").select("title, body").eq("user_id", guardian.id);
      return data!.map(({ title, body }) => `${title}: ${body}`).sort();
    })
    .toEqual([
      "From Coach Ken: There is a reply to your practice video.",
      "From Coach Ken: You have a new message.",
    ]);

  await check(page, "/family");
  await expect(page.getByRole("link", { name: "Read message from Ken" })).toBeVisible();
  await expect(page.getByRole("link", { name: `Read reply: ${drill}` })).toBeVisible();
  if (process.env.SHOTS) {
    await page.screenshot({ path: `${process.env.SHOTS}/english-home.png`, fullPage: true });
  }
  for (const url of [
    "/notices",
    "/notifications",
    "/guide",
    "/family/history",
    "/family/videos",
    `/family/videos/${menu!.id}?player=${player}`,
    "/family/profile",
    `/family/messages/${coach.id}?player=${player}`,
    "/no-such-page",
  ]) {
    await check(page, url);
  }

  // 連絡と記録と、入力の誤り
  await page.goto(`/family/messages/${coach.id}?player=${player}`);
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Enter a message.")).toBeVisible();
  await page.getByLabel("Message to Ken").fill("Thank you");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Message sent.")).toBeVisible();
  await page.goto("/family");
  await page.getByText("Add today’s record").click();
  await page.getByLabel("Pitch speed (km/h)").fill("999");
  await page.getByRole("button", { name: "Save record" }).click();
  await expect(page.getByText("Enter a current pitch speed from 30 to 170 km/h.")).toBeVisible();
  await page.getByLabel("Pitch speed (km/h)").fill("95");
  await page.getByRole("button", { name: "Save record" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await check(page);
  await page.goto(`/family/profile/edit?player=${player}`);
  await page.getByLabel("Height (cm)").fill("");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Enter the height.")).toBeVisible();
  await check(page);
  await page.getByLabel("Height (cm)").fill("151");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("151 cm")).toBeVisible();

  // 日本語に戻す
  await switchTo(page, "ja");
  await expect(page.getByRole("heading", { name: "プロフィール" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  expect(await languageOf(guardian)).toBe("ja");
});

test("招待からの登録と同意も英語でできる", async ({ page }) => {
  const coach = await createUser("Ken", ["coach"]);
  const player = await createPlayer("Alex", { coach, consent: false });
  const { token, hash } = newToken();
  await coach.client.rpc("create_invitation", {
    p_token_hash: hash,
    p_kind: "guardian",
    p_player_id: player,
  });
  await page.goto(`/invite/${token}`);
  await switchTo(page, "en");
  await expect(page.getByRole("heading", { name: "Sign up as a parent" })).toBeVisible();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Enter your name.")).toBeVisible();
  await check(page);
  await page.getByLabel("Your name").fill("Parent");
  await page.getByLabel("Email").fill(`${token.slice(0, 12)}@example.com`);
  await page.getByLabel("New password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Please read this first" })).toBeVisible();
  await check(page);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "I agree" }).click();
  await expect(page.getByRole("heading", { name: "Please fill in the profile" })).toBeVisible();
  await check(page);
  const { data } = await admin
    .from("guardian_players")
    .select("profile:profiles (language)")
    .eq("player_id", player)
    .single();
  expect(data?.profile.language).toBe("en");
});

test("コーチを兼ねる保護者が英語を選んでも、コーチの画面は日本語のまま", async ({ page }) => {
  const user = await createUser("Ken", ["coach", "guardian"]);
  await createPlayer("Alex", { coach: user, guardian: user });
  await loginInEnglish(page, user);
  await page.goto("/coach");
  await expect(page.getByRole("heading", { name: "担当選手", exact: true })).toBeVisible();
  await page.goto("/coach/players/new");
  await page.getByRole("button", { name: "選手を登録する" }).click();
  await expect(page.getByText("氏名を入力してください。")).toBeVisible();
  await page.getByRole("link", { name: "Parent / Player" }).click();
  await expect(page.getByRole("heading", { name: "Alex’s practice" })).toBeVisible();
});
