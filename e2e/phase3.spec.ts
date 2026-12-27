import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { admin, createPlayer, createUser, newToken } from "../tests/local-supabase";
import { expectNoSidewaysScroll, login, otherDevice } from "./helpers";

// 外部のYouTubeには接続せず、渡しているURLだけを確かめる
async function blockYouTube(page: Page) {
  await page.route(/youtube/, (route) => route.fulfill({ contentType: "text/html", body: "" }));
}
const player = (page: Page) => page.locator("iframe");

test("1本の動画から2つのドリルを登録し、タグで探して配信すると、区間を見られる", async ({
  page,
  browser,
}) => {
  test.setTimeout(60_000);
  const manager = await createUser("管理者", ["admin"]);
  const coachUser = await createUser("コーチ", ["coach"]);
  const guardianUser = await createUser("保護者", ["guardian"]);
  const child = `選手${randomUUID().slice(0, 6)}`;
  await createPlayer(child, { coach: coachUser, guardian: guardianUser });
  const key = randomUUID().slice(0, 6);
  const youtubeId = newToken().token.slice(0, 11);

  // タグ
  await blockYouTube(page);
  await login(page, manager);
  await page.getByRole("link", { name: "タグ", exact: true }).click();
  for (const tag of [`開き${key}`, `股${key}`]) {
    await page.getByLabel("タグを追加").fill(tag);
    await page.getByRole("button", { name: "追加する" }).click();
    await expect(page.getByRole("listitem").filter({ hasText: tag })).toBeVisible();
    await expect(page.getByLabel("タグを追加")).toHaveValue("");
  }
  await page.getByLabel("タグを追加").fill(`開き${key}`);
  await page.getByRole("button", { name: "追加する" }).click();
  await expect(page.getByText(`「開き${key}」は登録済みです。`)).toBeVisible();
  await expectNoSidewaysScroll(page);

  // 動画。YouTube以外と、利用条件の未確認は保存できない
  await page.getByRole("link", { name: "動画", exact: true }).click();
  await page.getByRole("link", { name: "動画を登録する" }).click();
  await page.getByLabel("YouTubeのURL").fill("https://example.com/watch?v=abcdefghijk");
  await page.getByLabel("動画の名前").fill(`基礎${key}`);
  await page.getByRole("radio", { name: "他の人の動画" }).check();
  await page.getByRole("button", { name: "動画を登録する" }).click();
  await expect(page.getByText("YouTubeの動画のURLを貼り付けてください。")).toBeVisible();
  await expect(page.getByText("チェックを付けてください。")).toBeVisible();
  await page.getByLabel("YouTubeのURL").fill(`https://youtu.be/${youtubeId}?si=x`);
  await page.getByRole("checkbox", { name: /利用条件を確認した/ }).check();
  await page.getByRole("button", { name: "動画を登録する" }).click();
  await expect(page.getByRole("heading", { name: `基礎${key}` })).toBeVisible();

  // 続けて2つのドリルを登録する
  const drills = [
    { name: `甲${key}`, start: "0:15", end: "0:40", areas: ["ピッチング"], tags: [`開き${key}`] },
    {
      name: `乙${key}`,
      start: "1:05",
      end: "1:30",
      areas: ["バッティング", "守備"],
      tags: [`開き${key}`, `股${key}`],
    },
  ];
  for (const [index, drill] of drills.entries()) {
    await page.getByRole("link", { name: "この動画からドリルを追加する" }).click();
    await page.getByLabel("メニュー名").fill(drill.name);
    if (index === 0) {
      await page.getByRole("button", { name: "メニューを登録する" }).click();
      await expect(page.getByText("分野を1つ以上選んでください。")).toBeVisible();
    }
    for (const area of drill.areas) await page.getByRole("checkbox", { name: area }).check();
    await page.getByLabel("目的").fill("目的の説明");
    await page.getByLabel("やり方").fill("立つ\n投げる");
    for (const tag of drill.tags) await page.getByRole("checkbox", { name: tag }).check();
    if (index === 0) {
      await page.getByLabel("開始").fill("0:40");
      await page.getByLabel("終了").fill("0:15");
      await page.getByRole("button", { name: "メニューを登録する" }).click();
      await expect(page.getByText("終了は、開始より後の時間にしてください。")).toBeVisible();
      await expect(page.getByLabel("メニュー名")).toHaveValue(drill.name);
    }
    await page.getByLabel("開始").fill(drill.start);
    await page.getByLabel("終了").fill(drill.end);
    await page.getByRole("button", { name: `動画を見る（${drill.start}〜${drill.end}）` }).click();
    await expect(player(page)).toHaveAttribute("src", new RegExp(`/embed/${youtubeId}\\?`));
    await expectNoSidewaysScroll(page);
    await page.getByRole("button", { name: "メニューを登録する" }).click();
    await expect(page.getByText(`この動画のドリル（${index + 1}件）`)).toBeVisible();
  }
  await expect(page.getByText("ドリルで使っているため削除できません。")).toBeVisible();
  await expectNoSidewaysScroll(page);

  // コーチは課題にタグを付け、そこからメニューを探す
  const coach = await otherDevice(browser);
  await blockYouTube(coach);
  await login(coach, coachUser);
  await coach.getByRole("link", { name: new RegExp(child) }).click();
  await coach.getByText("新しい課題を書く").click();
  await coach.getByLabel("課題の内容").last().fill("早く開く");
  for (const tag of drills[1]!.tags) await coach.getByRole("checkbox", { name: tag }).check();
  await coach.getByRole("button", { name: "課題を追加する" }).click();
  await coach.getByRole("link", { name: "この課題に合うメニューを探す" }).click();
  const choices = coach.getByRole("group", { name: "練習メニュー" }).getByRole("checkbox");
  await expect(coach.getByText("2件のメニューを表示中")).toBeVisible();
  await expect(choices.first()).toHaveAccessibleName(new RegExp(drills[1]!.name));
  await choices.first().check();
  await expectNoSidewaysScroll(coach);
  // 分野を切り替えても、選んだものは残る
  await expect(coach.getByText("バッティング1・守備1")).toBeVisible();
  await coach.getByRole("radio", { name: "体づくり" }).check();
  await expect(coach.getByText("条件に合うメニューがありません。")).toBeVisible();
  await expectNoSidewaysScroll(coach);
  await coach.getByRole("radio", { name: "守備" }).check();
  await expect(coach.getByText("1件のメニューを表示中", { exact: true })).toBeVisible();
  await expect(choices.first()).toBeChecked();
  await coach.getByRole("button", { name: `${child}さんに配信する` }).click();
  await expect(coach.getByText("練習メニューを配信しました。")).toBeVisible();

  // 保護者は指定した区間を見る
  const guardian = await otherDevice(browser);
  await blockYouTube(guardian);
  await login(guardian, guardianUser);
  await expect(guardian.getByRole("heading", { name: "バッティング" })).toBeVisible();
  await guardian.getByRole("link", { name: new RegExp(drills[1]!.name) }).click();
  await expect(player(guardian)).toHaveCount(0);
  await guardian.getByRole("button", { name: "動画を見る（1:05〜1:30）" }).click();
  await expect(player(guardian)).toHaveAttribute("src", /start=65&end=90/);
  await expect(guardian.getByRole("button", { name: "もう一度最初から見る" })).toBeVisible();
  await expect(guardian.getByRole("link", { name: "YouTubeで開く" })).toHaveAttribute(
    "href",
    `https://www.youtube.com/watch?v=${youtubeId}&t=65s`,
  );
  await expectNoSidewaysScroll(guardian);

  // 編集は配信済みにも反映。「使わない」にしても、配信済みの分は残る
  await page.getByRole("link", { name: drills[1]!.name }).click();
  await expect(page.getByLabel("開始")).toHaveValue("1:05");
  await page.getByLabel("目的").fill("直した目的");
  await page.getByRole("button", { name: "変更を保存する" }).click();
  await expect(page.getByText("メニューを保存しました。")).toBeVisible();
  await page.getByRole("link", { name: new RegExp(drills[1]!.name) }).click();
  await page.getByRole("button", { name: "このメニューを使わない" }).click();
  await page.getByRole("button", { name: "使わない", exact: true }).click();
  await expect(page.getByText("いまは使わないメニューです。")).toBeVisible();
  await guardian.reload();
  await expect(guardian.getByText("直した目的")).toBeVisible();
  await coach.getByRole("link", { name: "この課題に合うメニューを探す" }).click();
  await expect(coach.getByText("1件のメニューを表示中", { exact: true })).toBeVisible();
  await expect(coach.getByText(drills[1]!.name)).toHaveCount(0);
  await page.getByRole("button", { name: "また使えるようにする" }).click();
  await page.getByRole("button", { name: "使えるようにする", exact: true }).click();
  await expect(page.getByRole("button", { name: "このメニューを使わない" })).toBeVisible();

  // タグの名前変更と、使用件数を見せたうえでの削除
  await page.getByRole("link", { name: "タグ", exact: true }).click();
  const row = page.getByRole("listitem").filter({ hasText: `股${key}` });
  await expect(row.locator("summary")).toContainText("メニュー1件・課題1件");
  await row.getByText(`股${key}`).first().click();
  await row.getByLabel("新しい名前").fill(`腰${key}`);
  await row.getByRole("button", { name: "変更する" }).click();
  const renamed = page.getByRole("listitem").filter({ hasText: `腰${key}` });
  await renamed.getByRole("button", { name: "このタグを削除する" }).click();
  await expect(page.getByRole("dialog").getByText("から、このタグが外れます。")).toBeVisible();
  await page.getByRole("button", { name: "削除する", exact: true }).click();
  await expect(renamed).toHaveCount(0);
});

test("管理者以外は管理画面を開けず、動画のないメニューは今までどおり表示される", async ({
  page,
}) => {
  const coach = await createUser("コーチ", ["coach"]);
  await login(page, coach);
  for (const path of ["menus", "menus/new", "videos", "videos/new", "tags"]) {
    await page.goto(`/admin/${path}`);
    await expect(page).toHaveURL(/\/coach$/);
  }
  const player = await createPlayer("選手", { coach });
  await admin.from("player_issues").insert({
    player_id: player,
    category: "physical",
    description: "タグのない課題",
  });
  await page.goto(`/coach/players/${player}`);
  await expect(page.getByRole("listitem").filter({ hasText: "タグのない課題" })).toBeVisible();
  await expect(page.getByRole("link", { name: "この課題に合うメニューを探す" })).toHaveCount(0);
  await page.goto(`/coach/players/${player}/assign`);
  const menu = page.getByRole("listitem").filter({ hasText: "フロントランジ" });
  await menu.getByText("やり方を見る").click();
  await expect(menu.getByText("前の足で床を押し")).toBeVisible();
});
