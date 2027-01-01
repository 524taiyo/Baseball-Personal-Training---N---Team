import path from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { admin, createPlayer, createUser, dateFromToday, menuIds } from "../tests/local-supabase";
import { en, enLong, enStaff } from "../src/lib/i18n/en";
import { japanese, makeTranslate, type Translate } from "../src/lib/i18n/translate";
import { login } from "./helpers";

const fixture = (name: string) => path.join("e2e", "fixtures", name);

/** target を画面の中央に出し、赤い枠で囲んで撮る */
async function shoot(t: Translate, page: Page, name: string, target?: Locator) {
  // お知らせが、撮りたい場所に重ならないようにする
  await page.addStyleTag({ content: "[data-notice-popup]{display:none}" });
  if (target) {
    // 読み込みの途中では、対象が隠れたまま見つかることがある
    await expect(target).toBeVisible();
    await target.evaluate((element) => element.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(900);
    const box = (await target.boundingBox())!;
    await page.evaluate(({ x, y, width, height }) => {
      const mark = document.createElement("div");
      mark.id = "guide-mark";
      mark.style.cssText = `position:fixed;z-index:99;pointer-events:none;border:4px solid #e8350e;border-radius:12px;left:${Math.max(2, x - 6)}px;top:${y - 6}px;width:${Math.min(width + 12, 371 - Math.max(2, x - 6))}px;height:${height + 12}px;box-sizing:border-box`;
      // 開いている確認画面より手前に出す
      (document.querySelector("dialog[open]") ?? document.body).append(mark);
    }, box);
  } else {
    await page.waitForTimeout(900);
  }
  // 招待リンクは、実際の公開先のアドレスに見せる
  await page.evaluate(() => {
    for (const input of document.querySelectorAll<HTMLInputElement>("input[readonly]")) {
      input.value = "https://baseball-personal-training.vercel.app/invite/";
    }
  });
  await page.screenshot({
    path: `public/guide/${t.lang === "en" ? "en/" : ""}${name}.jpg`,
    type: "jpeg",
    quality: 72,
  });
  await page.evaluate(() => document.getElementById("guide-mark")?.remove());
}

const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });
const link = (page: Page, name: string, exact = false) =>
  page.getByRole("main").getByRole("link", { name, exact }).first();

/** 画面の言葉と、見本の言葉。見本は手元のDBだけに入れる */
const english = makeTranslate("en", {
  ...en,
  ...enStaff,
  ...enLong,
  "見本 コーチ": "Mihon",
  "見本 コーチ1": "Coach One",
  "見本 コーチ2": "Coach Two",
  "見本 管理者": "Mihon Admin",
  "見本 保護者": "Mihon Parent",
  "見本 太郎": "Taro",
  "見本 次郎": "Jiro",
  "見本 花子": "Hanako",
  "ゆっくり、ていねいに。": "Take it slow.",
  "軸足が安定してきました。次は腕の振りも見せてください。":
    "Your back leg is steadier now. Next, show me your arm action.",
  "投げるときに、上半身が早く開く": "Upper body opens too early when throwing",
  投球フォームの基本: "Pitching basics",
});

const sampleMenus: [string, string, string[]][] = [
  [
    "Single-leg balance",
    "Keep the back leg steady when pitching",
    ["Stand on your back leg", "Lift the other knee", "Hold for 5 seconds"],
  ],
  ["Hip hinge", "Bend from the hips", ["Stand tall", "Push your hips back"]],
  ["Finish and hold", "Stay balanced to the end", ["Throw slowly", "Hold the finish"]],
  ["Front lunge", "Build strength to land on", ["Step forward", "Lower slowly"]],
  ["Hip stretch", "Loosen up the hips", ["Kneel on one knee", "Lean forward"]],
  ["Kneeling throw", "Use your chest when you throw", ["Kneel", "Throw gently"]],
  ["Towel drill", "Smooth arm action", ["Hold a towel", "Swing it"]],
  ["Chest rotation", "Loosen up the chest", ["Get on all fours", "Open your elbow up"]],
  ["Hip-first drill", "Lead with the hips", ["Stand by a wall", "Touch it with your hip"]],
];
const sampleTags = [
  "Balance",
  "Hips",
  "Arm action",
  "Back leg",
  "Finish",
  "Chest",
  "Leg strength",
  "Weight shift",
  "Opening up",
];

/** 英語の画面を撮るとき、見本のメニューとタグも英語にする */
async function translateSamples() {
  const [menus, tags] = await Promise.all([
    admin.from("training_menus").select("id").order("name"),
    admin.from("tags").select("id").order("name"),
  ]);
  await Promise.all([
    ...sampleMenus.map(([name_en, purpose_en, instructions_en], index) =>
      admin
        .from("training_menus")
        .update({ name_en, purpose_en, instructions_en })
        .eq("id", menus.data![index]!.id),
    ),
    ...sampleTags.map((name, index) =>
      admin.from("tags").update({ name }).eq("id", tags.data![index]!.id),
    ),
  ]);
}

async function loginIn(t: Translate, page: Page, user: { email: string }) {
  await login(page, user);
  if (t.lang === "ja") return;
  await button(page, "Switch to English").click();
  await expect(button(page, "Log out")).toBeVisible();
}

async function setUp(t: Translate) {
  const [coach, guardian] = await Promise.all([
    createUser(t("見本 コーチ"), ["coach"]),
    createUser(t("見本 保護者"), ["guardian"]),
  ]);
  const player = await createPlayer(t("見本 太郎"), { coach, guardian });
  const menus = await menuIds(3);
  const { data } = await admin
    .from("training_assignments")
    .insert({
      player_id: player,
      coach_id: coach.id,
      start_date: dateFromToday(0),
      end_date: dateFromToday(6),
      comment: t("ゆっくり、ていねいに。"),
    })
    .select("id")
    .single();
  const { data: items } = await admin
    .from("training_assignment_items")
    .insert(menus.map((menu_id, position) => ({ assignment_id: data!.id, menu_id, position })))
    .select("id, position, menu:training_menus (name, name_en)")
    .order("position");
  const { name, name_en } = items![0]!.menu;
  const menuName = t.lang === "en" ? name_en! : name;
  return { coach, guardian, player, item: items![0]!, menuName };
}

for (const t of [japanese, english]) {
  test(`保護者とコーチ（${t.lang}）`, async ({ page, browser }) => {
    test.setTimeout(120_000);
    if (t.lang === "en") await translateSamples();
    const { coach, guardian, player, item, menuName } = await setUp(t);
    const other = await browser.newContext({
      viewport: { width: 375, height: 480 },
      deviceScaleFactor: 2,
      locale: "ja-JP",
    });
    const coachPage = await other.newPage();
    await loginIn(t, page, guardian);
    await loginIn(t, coachPage, coach);

    await page.goto("/family");
    await shoot(t, page, "family-practice-1", link(page, menuName));
    await page.goto(`/family/menus/${item.id}`);
    await shoot(
      t,
      page,
      "family-practice-2",
      page.getByRole("heading", { name: t("やり方") }).locator(".."),
    );
    await shoot(t, page, "family-video-1", page.getByText(t("動画を撮る・選ぶ")));
    await page.getByLabel(t("動画を撮る・選ぶ")).setInputFiles(fixture("guide.webm"));
    await shoot(t, page, "family-video-2", button(page, t("この動画を送る")));
    await button(page, t("この動画を送る")).click();
    await expect(page.getByText(t("動画を送りました。コーチの返信を待ちましょう。"))).toBeVisible();

    await coachPage.goto("/coach");
    await shoot(t, coachPage, "coach-reply-1", link(coachPage, menuName));
    await link(coachPage, menuName).click();
    await coachPage
      .getByLabel(t("{label}への返信", { label: t("最新") }))
      .fill(t("軸足が安定してきました。次は腕の振りも見せてください。"));
    await shoot(t, coachPage, "coach-reply-2", button(coachPage, t("返信を送る")));
    await button(coachPage, t("返信を送る")).click();
    await expect(coachPage.getByText(t("返信を送りました。"))).toBeVisible();

    await page.goto("/family");
    await shoot(t, page, "family-reply-1", link(page, t("{name}の返信を読む", { name: menuName })));
    await link(page, t("{name}の返信を読む", { name: menuName })).click();
    await shoot(
      t,
      page,
      "family-reply-2",
      page.getByText(t("軸足が安定してきました。次は腕の振りも見せてください。")),
    );

    await page.goto("/family/profile");
    await shoot(t, page, "family-profile-1", link(page, t("プロフィールを編集する")));
    await link(page, t("プロフィールを編集する")).click();
    await shoot(t, page, "family-profile-2", button(page, t("変更を保存する")));

    const c = coachPage;
    await c.goto(`/coach/players/${player}`);
    await shoot(t, c, "coach-assign-1", link(c, t("練習メニューを作成する")));
    await shoot(t, c, "coach-issue-1", c.getByText(t("新しい課題を書く")));
    await c.getByText(t("新しい課題を書く")).click();
    await c.getByLabel(t("課題の内容")).last().fill(t("投げるときに、上半身が早く開く"));
    await shoot(t, c, "coach-issue-2", button(c, t("課題を追加する")));
    await c.goto(`/coach/players/${player}/assign`);
    const menu = c
      .getByRole("group", { name: t("練習メニュー") })
      .getByRole("checkbox")
      .first();
    await menu.check();
    await shoot(t, c, "coach-assign-2", menu.locator(".."));
    await shoot(t, c, "coach-assign-3", c.getByRole("group", { name: t("長さ") }));
    await shoot(
      t,
      c,
      "coach-assign-4",
      button(c, t("{name}さんに配信する", { name: t("見本 太郎") })),
    );
    await c.goto("/coach");
    await shoot(t, c, "coach-register-1", link(c, t("選手を登録する")));
    await link(c, t("選手を登録する")).click();
    await c.getByLabel(t("氏名")).fill(t("見本 花子"));
    await shoot(t, c, "coach-register-2", button(c, t("選手を登録する")));
    await button(c, t("選手を登録する")).click();
    await shoot(t, c, "coach-register-3", button(c, t("保護者の招待リンクを発行する")));
    await button(c, t("保護者の招待リンクを発行する")).click();
    await shoot(t, c, "coach-register-4", button(c, t("リンクをコピーする")));
    await shootLibrary(t, c, "coach");
  });

  test(`管理者（${t.lang}）`, async ({ page }) => {
    test.setTimeout(60_000);
    const user = await createUser(t("見本 管理者"), ["admin"]);
    const [coach] = await Promise.all([
      createUser(t("見本 コーチ1"), ["coach"]),
      createUser(t("見本 コーチ2"), ["coach"]),
    ]);
    const player = await createPlayer(t("見本 次郎"), { coach });
    await loginIn(t, page, user);
    await page.goto("/admin");
    await shoot(t, page, "admin-invite-1", button(page, t("コーチの招待リンクを発行する")));
    await button(page, t("コーチの招待リンクを発行する")).click();
    await shoot(t, page, "admin-invite-2", button(page, t("リンクをコピーする")));
    const row = page
      .locator("summary")
      .filter({ hasText: t("見本 コーチ1") })
      .first();
    await shoot(t, page, "admin-password-1", row);
    await row.click();
    await shoot(
      t,
      page,
      "admin-password-2",
      button(page, t("パスワード再設定リンクを発行する")).first(),
    );
    await page.goto(`/admin/players/${player}`);
    await shoot(t, page, "admin-delete-1", button(page, t("この選手の情報をすべて消す")));
    await page.goto(`/admin/players/${player}`);
    await shoot(t, page, "admin-coach-1", page.getByLabel(t("追加するコーチ")));
    await page
      .getByRole("group", { name: t("担当する分野") })
      .getByRole("checkbox", { name: t("バッティング") })
      .check();
    await button(page, t("担当に追加する")).click();
    await shoot(
      t,
      page,
      "admin-coach-2",
      page.getByRole("dialog").getByRole("button", { name: t("追加する") }),
    );
    await shootLibrary(t, page, "admin");
  });
}

/** 動画とドリルの登録は、管理者とコーチで同じ操作 */
async function shootLibrary(t: Translate, page: Page, side: "admin" | "coach") {
  await page.goto(`/${side}/videos`);
  await shoot(t, page, `${side}-menu-1`, link(page, t("動画を登録する")));
  await link(page, t("動画を登録する")).click();
  await page
    .getByLabel(t("動画のURL"))
    .fill(
      `https://youtu.be/${side === "admin" ? "abcdefghij" : "lmnopqrstu"}${t.lang === "en" ? 1 : 2}`,
    );
  await page.getByLabel(t("動画の名前")).fill(t("投球フォームの基本"));
  await page.getByRole("radio", { name: t("自分たちの動画") }).check();
  await shoot(t, page, `${side}-menu-2`, button(page, t("動画を登録する")));
  await button(page, t("動画を登録する")).click();
  await shoot(t, page, `${side}-menu-3`, link(page, t("この動画からドリルを追加する")));
  await link(page, t("この動画からドリルを追加する")).click();
  await shoot(t, page, `${side}-menu-4`, button(page, t("メニューを登録する")));
}
