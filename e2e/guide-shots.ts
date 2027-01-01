import path from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { admin, createPlayer, createUser, dateFromToday, menuIds } from "../tests/local-supabase";
import { login } from "./helpers";

const fixture = (name: string) => path.join("e2e", "fixtures", name);

/** target を画面の中央に出し、赤い枠で囲んで撮る */
async function shoot(page: Page, name: string, target?: Locator) {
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
  await page.screenshot({ path: `public/guide/${name}.jpg`, type: "jpeg", quality: 72 });
  await page.evaluate(() => document.getElementById("guide-mark")?.remove());
}

const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });
const link = (page: Page, name: string, exact = false) =>
  page.getByRole("main").getByRole("link", { name, exact }).first();

async function setUp() {
  const [coach, guardian] = await Promise.all([
    createUser("見本 コーチ", ["coach"]),
    createUser("見本 保護者", ["guardian"]),
  ]);
  const player = await createPlayer("見本 太郎", { coach, guardian });
  const menus = await menuIds(3);
  const { data } = await admin
    .from("training_assignments")
    .insert({
      player_id: player,
      coach_id: coach.id,
      start_date: dateFromToday(0),
      end_date: dateFromToday(6),
      comment: "ゆっくり、ていねいに。",
    })
    .select("id")
    .single();
  const { data: items } = await admin
    .from("training_assignment_items")
    .insert(menus.map((menu_id, position) => ({ assignment_id: data!.id, menu_id, position })))
    .select("id, position, menu:training_menus (name)")
    .order("position");
  return { coach, guardian, player, item: items![0]!, menuName: items![0]!.menu.name };
}

test("保護者とコーチ", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const { coach, guardian, player, item, menuName } = await setUp();
  const other = await browser.newContext({
    viewport: { width: 375, height: 480 },
    deviceScaleFactor: 2,
    locale: "ja-JP",
  });
  const coachPage = await other.newPage();
  await login(page, guardian);
  await login(coachPage, coach);

  await page.goto("/family");
  await shoot(page, "family-practice-1", link(page, menuName));
  await page.goto(`/family/menus/${item.id}`);
  await shoot(
    page,
    "family-practice-2",
    page.getByRole("heading", { name: "やり方" }).locator(".."),
  );
  await shoot(page, "family-video-1", page.getByText(/^動画を撮る・選ぶ/));
  await page.getByLabel(/動画を撮る・選ぶ/).setInputFiles(fixture("guide.webm"));
  await shoot(page, "family-video-2", button(page, "この動画を送る"));
  await button(page, "この動画を送る").click();
  await expect(page.getByText("動画を送りました。")).toBeVisible();

  await coachPage.goto("/coach");
  await shoot(coachPage, "coach-reply-1", link(coachPage, menuName));
  await link(coachPage, menuName).click();
  await coachPage
    .getByLabel("最新への返信")
    .fill("軸足が安定してきました。次は腕の振りも見せてください。");
  await shoot(coachPage, "coach-reply-2", button(coachPage, "返信を送る"));
  await button(coachPage, "返信を送る").click();
  await expect(coachPage.getByText("返信を送りました。")).toBeVisible();

  await page.goto("/family");
  await shoot(page, "family-reply-1", link(page, `${menuName}の返信を読む`));
  await link(page, `${menuName}の返信を読む`).click();
  await shoot(page, "family-reply-2", page.getByText("軸足が安定してきました。"));

  await page.goto("/family/profile");
  await shoot(page, "family-profile-1", link(page, "プロフィールを編集する"));
  await link(page, "プロフィールを編集する").click();
  await shoot(page, "family-profile-2", button(page, "変更を保存する"));

  const c = coachPage;
  await c.goto(`/coach/players/${player}`);
  await shoot(c, "coach-assign-1", link(c, "練習メニューを作成する"));
  await shoot(c, "coach-issue-1", c.getByText("新しい課題を書く"));
  await c.getByText("新しい課題を書く").click();
  await c.getByLabel("課題の内容").last().fill("投げるときに、上半身が早く開く");
  await shoot(c, "coach-issue-2", button(c, "課題を追加する"));
  await c.goto(`/coach/players/${player}/assign`);
  const menu = c.getByRole("group", { name: "練習メニュー" }).getByRole("checkbox").first();
  await menu.check();
  await shoot(c, "coach-assign-2", menu.locator(".."));
  await shoot(c, "coach-assign-3", c.getByRole("group", { name: "長さ" }));
  await shoot(c, "coach-assign-4", button(c, "見本 太郎さんに配信する"));
  await c.goto("/coach");
  await shoot(c, "coach-register-1", link(c, "選手を登録する"));
  await link(c, "選手を登録する").click();
  await c.getByLabel("氏名").fill("見本 花子");
  await shoot(c, "coach-register-2", button(c, "選手を登録する"));
  await button(c, "選手を登録する").click();
  await shoot(c, "coach-register-3", button(c, "保護者の招待リンクを発行する"));
  await button(c, "保護者の招待リンクを発行する").click();
  await shoot(c, "coach-register-4", button(c, "リンクをコピーする"));
  await shootLibrary(c, "coach");
});

test("管理者", async ({ page }) => {
  test.setTimeout(60_000);
  const user = await createUser("見本 管理者", ["admin"]);
  const [coach] = await Promise.all([
    createUser("見本 コーチ1", ["coach"]),
    createUser("見本 コーチ2", ["coach"]),
  ]);
  const player = await createPlayer("見本 次郎", { coach });
  await login(page, user);
  await page.goto("/admin");
  await shoot(page, "admin-invite-1", button(page, "コーチの招待リンクを発行する"));
  await button(page, "コーチの招待リンクを発行する").click();
  await shoot(page, "admin-invite-2", button(page, "リンクをコピーする"));
  const row = page.locator("summary").filter({ hasText: "見本" }).first();
  await shoot(page, "admin-password-1", row);
  await row.click();
  await shoot(page, "admin-password-2", button(page, "パスワード再設定リンクを発行する").first());
  await page.goto(`/admin/players/${player}`);
  await shoot(page, "admin-delete-1", button(page, "この選手の情報をすべて消す"));
  await page.goto(`/admin/players/${player}`);
  await shoot(page, "admin-coach-1", page.getByLabel("追加するコーチ"));
  await page
    .getByRole("group", { name: "担当する分野" })
    .getByRole("checkbox", { name: "バッティング" })
    .check();
  await button(page, "担当に追加する").click();
  await shoot(
    page,
    "admin-coach-2",
    page.getByRole("dialog").getByRole("button", { name: "追加する" }),
  );
  await shootLibrary(page, "admin");
});

/** 動画とドリルの登録は、管理者とコーチで同じ操作 */
async function shootLibrary(page: Page, side: "admin" | "coach") {
  await page.goto(`/${side}/videos`);
  await shoot(page, `${side}-menu-1`, link(page, "動画を登録する"));
  await link(page, "動画を登録する").click();
  await page
    .getByLabel("動画のURL")
    .fill(`https://youtu.be/${side === "admin" ? "abcdefghijk" : "lmnopqrstuv"}`);
  await page.getByLabel("動画の名前").fill("投球フォームの基本");
  await page.getByRole("radio", { name: "自分たちの動画" }).check();
  await shoot(page, `${side}-menu-2`, button(page, "動画を登録する"));
  await button(page, "動画を登録する").click();
  await shoot(page, `${side}-menu-3`, link(page, "この動画からドリルを追加する"));
  await link(page, "この動画からドリルを追加する").click();
  await shoot(page, `${side}-menu-4`, button(page, "メニューを登録する"));
}

/** 保護者・選手の使い方に出す、英語の画面 */
test("英語の保護者の画面", async ({ page }) => {
  test.setTimeout(60_000);
  const { guardian, player, coach, item } = await setUp();
  // 手元のDBだけの、見本の言葉。コーチが書いた文章は訳さないので、英語で入れておく
  const menuName = "Single-leg balance";
  const { data: menuId } = await admin
    .from("training_assignment_items")
    .select("menu_id")
    .eq("id", item.id)
    .single();
  await Promise.all([
    admin.from("players").update({ name: "Taro" }).eq("id", player),
    admin.from("profiles").update({ display_name: "Mihon" }).eq("id", coach.id),
    admin.from("profiles").update({ display_name: "Parent" }).eq("id", guardian.id),
    admin.from("training_assignments").update({ comment: "Take it slow." }).eq("player_id", player),
    admin
      .from("training_menus")
      .update({
        name: menuName,
        purpose: "Keep the back leg steady when pitching",
        instructions: ["Stand on your back leg", "Lift the other knee", "Hold for 5 seconds"],
      })
      .eq("id", menuId!.menu_id),
  ]);
  await login(page, guardian);
  await button(page, "Switch to English").click();
  await expect(button(page, "Log out")).toBeVisible();

  await page.goto("/family");
  await shoot(page, "en/family-practice-1", link(page, menuName));
  await page.goto(`/family/menus/${item.id}`);
  const steps = page.getByRole("heading", { name: "How to do it" }).locator("..");
  await shoot(page, "en/family-practice-2", steps);
  await shoot(page, "en/family-video-1", page.getByText(/^Record or choose a video/));
  await page.getByLabel(/Record or choose a video/).setInputFiles(fixture("guide.webm"));
  await shoot(page, "en/family-video-2", button(page, "Send this video"));
  await button(page, "Send this video").click();
  await expect(page.getByText("Video sent.")).toBeVisible();

  const reply = "Your back leg is steadier now.";
  const { data: sent } = await admin
    .from("video_submissions")
    .select("id")
    .eq("player_id", player)
    .single();
  await coach.client.rpc("save_feedback", { p_submission_id: sent!.id, p_feedback: reply });
  await page.goto("/family");
  await shoot(page, "en/family-reply-1", link(page, `Read reply: ${menuName}`));
  await link(page, `Read reply: ${menuName}`).click();
  await shoot(page, "en/family-reply-2", page.getByText(reply));
  await page.goto("/family/profile");
  await shoot(page, "en/family-profile-1", link(page, "Edit profile"));
  await link(page, "Edit profile").click();
  await shoot(page, "en/family-profile-2", button(page, "Save changes"));
});
