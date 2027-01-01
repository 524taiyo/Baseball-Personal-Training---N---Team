import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { admin, createPlayer, createUser, dateFromToday, newToken } from "../tests/local-supabase";
import { expectNoSidewaysScroll, login, otherDevice } from "./helpers";

// 外部のYouTubeには接続せず、渡しているURLだけを確かめる
async function blockYouTube(page: Page) {
  await page.route(/youtube|instagram|twitter/, (route) =>
    route.fulfill({ contentType: "text/html", body: "" }),
  );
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
  await page.getByLabel("動画のURL").fill("https://example.com/watch?v=abcdefghijk");
  await page.getByLabel("動画の名前").fill(`基礎${key}`);
  await page.getByRole("radio", { name: "他の人の動画" }).check();
  await page.getByRole("button", { name: "動画を登録する" }).click();
  await expect(
    page.getByText("YouTube・Instagram・Xの、動画1本のURLを貼り付けてください。"),
  ).toBeVisible();
  await expect(page.getByText("チェックを付けてください。")).toBeVisible();
  await page.getByLabel("動画のURL").fill(`https://youtu.be/${youtubeId}?si=x`);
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
    await page.getByLabel("メニュー名", { exact: true }).fill(drill.name);
    if (index === 0) {
      await page.getByRole("button", { name: "メニューを登録する" }).click();
      await expect(page.getByText("分野を1つ以上選んでください。")).toBeVisible();
    }
    for (const area of drill.areas) await page.getByRole("checkbox", { name: area }).check();
    await page.getByLabel("目的", { exact: true }).fill("目的の説明");
    await page.getByLabel("やり方", { exact: true }).fill("立つ\n投げる");
    for (const tag of drill.tags) await page.getByRole("checkbox", { name: tag }).check();
    if (index === 0) {
      await page.getByLabel("開始").fill("0:40");
      await page.getByLabel("終了").fill("0:15");
      await page.getByRole("button", { name: "メニューを登録する" }).click();
      await expect(page.getByText("終了は、開始より後の時間にしてください。")).toBeVisible();
      await expect(page.getByLabel("メニュー名", { exact: true })).toHaveValue(drill.name);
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
  await page.getByLabel("目的", { exact: true }).fill("直した目的");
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

test("InstagramとXの動画を、時間なしでも登録できる", async ({ page, browser }) => {
  const [manager, coach, guardianUser] = await Promise.all([
    createUser("管理者", ["admin"]),
    createUser("コーチ", ["coach"]),
    createUser("保護者", ["guardian"]),
  ]);
  const child = await createPlayer("選手", { coach, guardian: guardianUser });
  const key = randomUUID().slice(0, 6);
  const code = newToken().token.slice(0, 11);
  const post = String(Date.now());
  const videos = [
    { service: "Instagram", url: `https://www.instagram.com/reel/${code}/?igsh=x`, time: null },
    { service: "X", url: `https://x.com/coach/status/${post}?s=20`, time: ["0:05", "0:12"] },
  ];
  await blockYouTube(page);
  await login(page, manager);
  for (const { service, url, time } of videos) {
    await page.goto("/admin/videos/new");
    await page.getByLabel("動画のURL").fill(url);
    await page.getByLabel("動画の名前").fill(`${service}${key}`);
    await page.getByRole("radio", { name: "自分たちの動画" }).check();
    await page.getByRole("button", { name: "動画を登録する" }).click();
    await page.getByRole("link", { name: "この動画からドリルを追加する" }).click();
    await page.getByLabel("メニュー名", { exact: true }).fill(`${service}の練習${key}`);
    await page.getByRole("checkbox", { name: "守備" }).check();
    await page.getByLabel("目的", { exact: true }).fill("目的の説明");
    await page.getByLabel("やり方", { exact: true }).fill("立つ");
    await expect(
      page.getByText(`${service}の動画は、指定した時間だけを再生できません。`),
    ).toBeVisible();
    if (time) {
      await page.getByLabel("開始").fill(time[0]!);
      await page.getByLabel("終了").fill(time[1]!);
    }
    await page.getByRole("button", { name: `${service}の動画を見る` }).click();
    await expectNoSidewaysScroll(page);
    await page.getByRole("button", { name: "メニューを登録する" }).click();
    await expect(page.getByText("この動画のドリル（1件）")).toBeVisible();
    await expect(page.getByText(time ? "0:05〜0:12" : "全体", { exact: true })).toBeVisible();
  }

  const { data: menus } = await admin.from("training_menus").select("id").like("name", `%${key}`);
  const { error } = await coach.client.rpc("create_assignment", {
    p_player_id: child,
    p_start_date: dateFromToday(0),
    p_weeks: 1,
    p_comment: "",
    p_menu_ids: menus!.map(({ id }) => id),
  });
  expect(error).toBeNull();

  const guardian = await otherDevice(browser);
  await blockYouTube(guardian);
  await login(guardian, guardianUser);
  await guardian.getByRole("link", { name: new RegExp(`Xの練習${key}`) }).click();
  await expect(guardian.locator("iframe")).toHaveCount(0);
  await guardian.getByRole("button", { name: "Xの動画を見る（0:05〜0:12）" }).click();
  await expect(guardian.getByText("見る場面：0:05〜0:12")).toBeVisible();
  await expect(guardian.locator("iframe")).toHaveAttribute("src", new RegExp(`id=${post}`));
  await expect(guardian.getByRole("link", { name: "Xで開く" })).toHaveAttribute(
    "href",
    `https://x.com/i/status/${post}`,
  );
  await expectNoSidewaysScroll(guardian);
  if (process.env.SHOTS) await guardian.screenshot({ path: `${process.env.SHOTS}/sns.png` });
  await guardian.goBack();
  await guardian.getByRole("link", { name: new RegExp(`Instagramの練習${key}`) }).click();
  await guardian.getByRole("button", { name: "Instagramの動画を見る" }).click();
  await expect(guardian.locator("iframe")).toHaveAttribute("src", new RegExp(`/p/${code}/embed`));
  await guardian.context().close();
});

test("コーチが動画とドリルを追加でき、ほかのコーチの分は見るだけになる", async ({
  page,
  browser,
}) => {
  const [coach, second] = await Promise.all([
    createUser("コーチ1", ["coach"]),
    createUser("コーチ2", ["coach"]),
  ]);
  const key = randomUUID().slice(0, 6);
  await blockYouTube(page);
  await login(page, coach);
  await page.getByRole("link", { name: "見本の動画" }).click();
  await page.getByRole("link", { name: "動画を登録する" }).click();
  await page.getByLabel("動画のURL").fill(`https://youtu.be/${newToken().token.slice(0, 11)}`);
  await page.getByLabel("動画の名前").fill(`動画${key}`);
  await page.getByRole("radio", { name: "自分たちの動画" }).check();
  await page.getByRole("button", { name: "動画を登録する" }).click();
  await expect(page).toHaveURL(/\/coach\/videos\/[0-9a-f-]+\?saved=1/);
  const videoPath = new URL(page.url()).pathname;

  const addDrill = async (target: Page, name: string) => {
    await target.getByRole("link", { name: "この動画からドリルを追加する" }).click();
    await target.getByLabel("メニュー名", { exact: true }).fill(name);
    await target.getByRole("checkbox", { name: "守備" }).check();
    await target.getByLabel("目的", { exact: true }).fill("目的の説明");
    await target.getByLabel("やり方", { exact: true }).fill("立つ");
    await target.getByLabel("開始").fill("0:05");
    await target.getByLabel("終了").fill("0:12");
    await target.getByRole("button", { name: "メニューを登録する" }).click();
    await expect(target.getByRole("link", { name })).toBeVisible();
  };
  await addDrill(page, `甲${key}`);
  await expect(page.getByRole("button", { name: "動画の情報を保存する" })).toBeVisible();
  await page.getByRole("link", { name: "メニュー", exact: true }).click();
  const menus = page.getByRole("list", { name: "メニューの一覧" });
  const count = page.getByRole("main").getByRole("status").last();
  await expect(count).toHaveText(/^全\d+件$/);
  // 言葉とプルダウンで絞り込め、合わなければ知らせる
  await page.getByLabel("言葉で探す").fill(`甲${key}`);
  await expect(count).toContainText("1件を表示");
  await page.getByLabel("追加した人").selectOption("ほかの人");
  await expect(page.getByText("条件に合うメニューがありません。")).toBeVisible();
  await page.getByLabel("追加した人").selectOption("自分");
  await page.getByLabel("分野").selectOption("守備");
  await expectNoSidewaysScroll(page);
  await menus.getByRole("link", { name: new RegExp(`甲${key}`) }).click();
  await page.getByLabel("目的", { exact: true }).fill("直した目的");
  await page.getByRole("button", { name: "変更を保存する" }).click();
  await expect(page.getByText("メニューを保存しました。")).toBeVisible();
  // 一覧へ戻っても、選んだ条件が残る
  await expect(page.getByLabel("追加した人")).toHaveValue("mine");
  await expect(menus.getByRole("listitem")).toHaveCount(1);
  await page.getByRole("button", { name: "絞り込みをやめる" }).click();
  await expect(count).toHaveText(/^全\d+件$/);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/lib1.png` });

  // 見本の動画は、ドリルの名前でも探せる
  await page.getByRole("link", { name: "見本の動画", exact: true }).click();
  await expect(page.getByRole("heading", { name: "見本の動画" })).toBeVisible();
  await page.getByLabel("言葉で探す").fill(`甲${key}`);
  await page.getByLabel("動画のサイト").selectOption("YouTube");
  await page.getByLabel("分野").selectOption("守備");
  const videos = page.getByRole("list", { name: "動画の一覧" }).getByRole("listitem");
  await expect(videos).toHaveCount(1);
  await expect(videos).toContainText("自分が追加");
  await page.setViewportSize({ width: 320, height: 640 });
  await expectNoSidewaysScroll(page);
  await page.setViewportSize({ width: 375, height: 812 });
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/lib3.png` });

  const other = await otherDevice(browser);
  await blockYouTube(other);
  await login(other, second);
  await other.goto("/coach/menus");
  await other.getByLabel("追加した人").selectOption("ほかの人");
  await other
    .getByRole("list", { name: "メニューの一覧" })
    .getByRole("link", { name: new RegExp(`甲${key}`) })
    .click();
  await expect(other.getByText("直せるのは、追加した人と管理者だけです。")).toBeVisible();
  await expect(other.getByText("直した目的")).toBeVisible();
  await expect(other.getByLabel("メニュー名", { exact: true })).toHaveCount(0);
  if (process.env.SHOTS) await other.screenshot({ path: `${process.env.SHOTS}/lib2.png` });
  await other.goto(videoPath);
  await expect(
    other.getByText("動画の情報を直せるのは、追加した人と管理者だけです。"),
  ).toBeVisible();
  await addDrill(other, `乙${key}`);
  await expectNoSidewaysScroll(other);
  await other.context().close();

  // ほかの人のドリルでも使われたら、動画を追加した本人も直せない
  await page.goto(videoPath);
  await expect(page.getByText(/ほかの人のドリルでも使っているため/)).toBeVisible();
  await expect(page.getByRole("button", { name: "動画の情報を保存する" })).toHaveCount(0);
  await page.goto("/admin/menus");
  await expect(page).toHaveURL(/\/coach$/);
});

test("コーチがタグを追加して直せ、ほかのコーチの分は名前だけが見える", async ({
  page,
  browser,
}) => {
  const [coach, second] = await Promise.all([
    createUser("コーチ1", ["coach"]),
    createUser("コーチ2", ["coach"]),
  ]);
  const key = randomUUID().slice(0, 6);
  await login(page, coach);
  await page.getByRole("link", { name: "タグ", exact: true }).click();
  await page.getByLabel("タグを追加").fill(`軸${key}`);
  await page.getByRole("button", { name: "追加する" }).click();
  const mine = page.getByRole("region", { name: "自分が追加したタグ" });
  await mine.getByText(`軸${key}`).click();
  await expect(mine.getByRole("button", { name: "このタグを削除する" })).toHaveCount(0);
  await mine.getByLabel("新しい名前").fill(`軸足${key}`);
  await mine.getByRole("button", { name: "変更する" }).click();
  await expect(mine.getByText(`軸足${key}`)).toBeVisible();
  await page.setViewportSize({ width: 320, height: 700 });
  await expectNoSidewaysScroll(page);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/tag.png` });

  const other = await otherDevice(browser);
  await login(other, second);
  await other.goto("/coach/tags");
  await expect(
    other.getByRole("region", { name: "ほかの人が追加したタグ" }).getByText(`軸足${key}`),
  ).toBeVisible();
  await expect(other.getByLabel("新しい名前")).toHaveCount(0);
  await other.goto("/coach/menus/new");
  await expect(other.getByRole("checkbox", { name: `軸足${key}` })).toBeVisible();
  await other.context().close();
});
