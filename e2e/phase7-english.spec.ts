import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import {
  admin,
  createPlayer,
  createUser,
  dateFromToday,
  must,
  newToken,
  PASSWORD,
  type TestUser,
} from "../tests/local-supabase";
import { expectNoSidewaysScroll, login, otherDevice } from "./helpers";

const switchTo = (page: Page, lang: "ja" | "en") =>
  page
    .getByRole("button", { name: lang === "en" ? "Switch to English" : "日本語に切り替える" })
    .click();

/** ほかの試験や見本が入れた、メニュー名などの日本語。人が書いた言葉は訳さない */
async function writtenWords(): Promise<string[]> {
  const [menus, tags, videos, profiles, players] = await Promise.all([
    admin.from("training_menus").select("name, purpose, instructions"),
    admin.from("tags").select("name"),
    admin.from("videos").select("title"),
    admin.from("profiles").select("display_name"),
    admin.from("players").select("name"),
  ]);
  return [
    ...menus.data!.flatMap(({ name, purpose, instructions }) => [name, purpose, ...instructions]),
    ...tags.data!.map(({ name }) => name),
    ...videos.data!.map(({ title }) => title),
    ...players.data!.map(({ name }) => name),
    ...profiles.data!.map(({ display_name }) => display_name),
  ].sort((a, b) => b.length - a.length);
}

/** 画面の文と、読み上げ用の名前に、日本語が残っていないこと。残った文をそのまま返す */
async function leftInJapanese(page: Page) {
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByText("Loading…")).toHaveCount(0);
  const words = await writtenWords();
  return page.evaluate((words) => {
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
    return texts.filter((text) =>
      /[ぁ-んァ-ヶ一-龠]/.test(words.reduce((rest, word) => rest.replaceAll(word, ""), text)),
    );
  }, words);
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

  // 日本語を選んでいるコーチの画面は、日本語のまま。返信と連絡は、英語の通知になる
  const c = await otherDevice(browser);
  await login(c, coach);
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

/** 架空の選手。配信・課題・動画・連絡を1つずつ持つ */
async function createBusyPlayer(coach: TestUser, guardian: TestUser) {
  const key = String(Date.now());
  const player = await createPlayer(`Alex ${key}`, { coach, guardian });
  const video = must(
    await admin
      .from("videos")
      .insert({
        provider: "youtube",
        external_id: key.slice(-11).padStart(11, "a"),
        title: `Form ${key}`,
        source: "own",
        created_by: coach.id,
      })
      .select("id")
      .single(),
  );
  const menu = must(
    await admin
      .from("training_menus")
      .insert({
        name: `軸足${key}`,
        areas: ["pitching"],
        purpose: "軸足を安定させる",
        instructions: ["片足で立つ"],
        name_en: `Balance ${key}`,
        purpose_en: "Keep the back leg steady",
        instructions_en: ["Stand on one leg"],
        video_id: video.id,
        start_seconds: 1,
        end_seconds: 5,
        created_by: coach.id,
      })
      .select("id")
      .single(),
  );
  const tag = must(
    await admin
      .from("tags")
      .insert({ name: `Hips ${key}`, created_by: coach.id })
      .select("id")
      .single(),
  );
  must(
    await admin.from("training_menu_tags").insert({ menu_id: menu.id, tag_id: tag.id }).select(),
  );
  const issue = must(
    await admin
      .from("player_issues")
      .insert({ player_id: player, category: "technical", description: "Opens too early" })
      .select("id")
      .single(),
  );
  must(
    await admin.from("player_issue_tags").insert({ issue_id: issue.id, tag_id: tag.id }).select(),
  );
  for (const [from, canceled_at] of [
    [0, null],
    [10, null],
    [-20, null],
    [-9, new Date().toISOString()],
  ] as const) {
    const assignment = must(
      await admin
        .from("training_assignments")
        .insert({
          player_id: player,
          coach_id: coach.id,
          start_date: dateFromToday(from),
          end_date: dateFromToday(from + 6),
          comment: "Slowly",
          canceled_at,
        })
        .select("id")
        .single(),
    );
    must(
      await admin
        .from("training_assignment_items")
        .insert({ assignment_id: assignment.id, menu_id: menu.id, position: 0 })
        .select(),
    );
  }
  return { key, player, menu: menu.id, video: video.id, issue: issue.id };
}

test("コーチと管理者の画面も、すべて英語で使える", async ({ page, browser }) => {
  test.setTimeout(180_000);
  const [staff, guardian] = await Promise.all([
    createUser("Ken", ["coach", "admin"]),
    createUser("Parent", ["guardian"]),
  ]);
  const { key, player, menu, video, issue } = await createBusyPlayer(staff, guardian);
  const waiting = await createPlayer(`Ben ${key}`, { coach: staff, consent: false });
  await page.setViewportSize({ width: 320, height: 640 });
  await loginInEnglish(page, staff);

  // 保護者が日本語で送っても、コーチには英語で届く
  const family = await otherDevice(browser);
  await login(family, guardian);
  await family.goto(`/family/messages/${staff.id}?player=${player}`);
  await family.getByLabel(/への連絡/).fill("Hello");
  await family.getByRole("button", { name: "連絡を送る" }).click();
  await expect(family.getByText("連絡を送りました。")).toBeVisible();
  await family.goto("/family");
  await family
    .getByRole("link", { name: `軸足${key}` })
    .first()
    .click();
  await family
    .getByLabel("動画を撮る・選ぶ")
    .setInputFiles(path.join("e2e", "fixtures", "guide.webm"));
  await family.getByRole("button", { name: "この動画を送る" }).click();
  await expect(family.getByText("動画を送りました。")).toBeVisible();
  await expect
    .poll(async () => {
      const { data } = await admin.from("notices").select("title").eq("user_id", staff.id);
      return data!.map(({ title }) => title).sort();
    })
    .toEqual([`Alex ${key} sent a practice video`, `New message from Alex ${key}`]);

  const base = `/coach/players/${player}`;
  const urls = [
    "/coach",
    base,
    `${base}?delivered=1`,
    `${base}/info`,
    `${base}/edit`,
    `${base}/history`,
    `${base}/videos`,
    `${base}/videos/${menu}`,
    `${base}/messages`,
    `${base}/assign?issue=${issue}`,
    `/coach/players/${waiting}`,
    `/coach/players/${waiting}/messages`,
    "/coach/players/new",
    "/admin",
    "/admin/players/new",
    `/admin/players/${player}`,
    `/admin/players/${waiting}`,
    `/admin/players/${player}/videos/${menu}`,
    `/admin/players/${player}/messages/${staff.id}`,
    ...["/coach", "/admin"].flatMap((side) => [
      `${side}/menus`,
      `${side}/menus/new`,
      `${side}/menus/new?video=${video}`,
      `${side}/menus/${menu}`,
      `${side}/videos`,
      `${side}/videos/new`,
      `${side}/videos/${video}`,
      `${side}/tags`,
    ]),
    "/guide",
    "/notices",
    "/notifications",
  ];
  for (const url of urls) {
    await page.goto(url);
    // 直す所を一度に見つけられるよう、最後まで続ける
    expect.soft(await leftInJapanese(page), url).toEqual([]);
    await expectNoSidewaysScroll(page);
    if (process.env.SHOTS && /^\/(coach|admin)$|assign|menus$|players\/[^/]*$/.test(url)) {
      const name = url.replace(/[^a-z]+/g, "-").slice(1, 30);
      await page.screenshot({ path: `${process.env.SHOTS}/staff-${name}.png`, fullPage: true });
    }
  }

  // 英語の名前でも、日本語の名前でも探せる
  await page.goto("/coach/menus");
  for (const word of [`balance ${key}`, `軸足${key}`]) {
    await page.getByLabel("Search").fill(word);
    await expect(page.getByRole("link", { name: `Balance ${key}` })).toBeVisible();
    await expect(page.getByText(/^Showing 1 of \d+$/)).toBeVisible();
  }

  // 入力の誤りと、確認の画面
  for (const [url, name, message] of [
    ["/coach/players/new", "Add a player", "Enter the name."],
    ["/coach/menus/new", "Add a drill", "Enter the drill name."],
    ["/coach/videos/new", "Add a video", "Enter the video name."],
    [`${base}/assign`, `Send to Alex ${key}`, "Choose at least one drill."],
    ["/coach/tags", "Add", "Enter the tag name."],
  ] as const) {
    await page.goto(url);
    await page.getByRole("button", { name, exact: true }).first().click();
    await expect(page.getByText(message)).toBeVisible();
    await check(page);
  }
  await page.goto("/coach/tags");
  await page.getByLabel("Add a tag").fill(`Hips ${key}`);
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText(`“Hips ${key}” already exists.`)).toBeVisible();

  // 配信
  await page.goto(`${base}/assign`);
  await page.getByRole("checkbox", { name: `Balance ${key}` }).check();
  await page.getByRole("button", { name: `Send to Alex ${key}` }).click();
  await expect(page.getByText(/^This overlaps with your plan for/)).toBeVisible();
  await check(page);
  await page.getByLabel("Start date").fill(dateFromToday(20));
  await page.getByText("2 weeks").click();
  await page.getByRole("button", { name: `Send to Alex ${key}` }).click();
  await expect(page.getByText(`The practice plan was sent to Alex ${key}.`)).toBeVisible();

  // 返信
  await page.goto(`${base}/videos/${menu}`);
  await page.getByLabel("Reply to: Latest").fill("Nice");
  await page.getByRole("button", { name: "Send reply" }).click();
  await expect(page.getByText("Reply sent.")).toBeVisible();
  await check(page);

  // 招待リンク
  await page.goto(`/coach/players/${waiting}`);
  await page.getByRole("button", { name: "Create a parent invitation link" }).click();
  await expect(page.getByText(/^Works once, until /)).toBeVisible();
  await check(page);

  await switchTo(page, "ja");
  await expect(page.getByRole("button", { name: "ログアウト" })).toBeVisible();
  await page.goto("/coach/menus");
  await expect(page.getByRole("heading", { name: "練習メニュー" })).toBeVisible();
});
