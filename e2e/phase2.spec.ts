import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { formatDate } from "../src/lib/assignments";
import {
  admin,
  createPlayer,
  createUser,
  dateFromToday,
  menuIds,
  newToken,
  PASSWORD,
  type TestUser,
} from "../tests/local-supabase";
import { expectNoSidewaysScroll, login, otherDevice, register } from "./helpers";

async function insertAssignment(
  player: string,
  coach: TestUser,
  startsIn: number,
  canceled = false,
) {
  const { data, error } = await admin
    .from("training_assignments")
    .insert({
      player_id: player,
      coach_id: coach.id,
      start_date: dateFromToday(startsIn),
      end_date: dateFromToday(startsIn + 6),
      comment: `配信${startsIn}${canceled ? "取消" : ""}`,
      canceled_at: canceled ? new Date().toISOString() : null,
    })
    .select("id")
    .single();
  if (error) throw error;
  const items = await admin
    .from("training_assignment_items")
    .insert(
      (await menuIds(2)).map((menu_id, position) => ({
        assignment_id: data.id,
        menu_id,
        position,
      })),
    )
    .select("id");
  if (items.error) throw items.error;
  return items.data[0]!.id;
}

test("招待から配信まで、管理者・コーチ・保護者がつながる", async ({ page, browser }) => {
  test.setTimeout(60_000);
  // 最初の管理者は、SQLで作った招待から登録する
  const { token, hash } = newToken();
  await admin
    .from("invitations")
    .insert({ token_hash: hash, kind: "owner", expires_at: dateFromToday(3) });
  await register(page, `/invite/${token}`, "管理 太郎");
  await page.getByRole("link", { name: "管理", exact: true }).click();
  await expectNoSidewaysScroll(page);
  await page.getByRole("button", { name: "コーチの招待リンクを発行する" }).click();
  const coachLink = await page.getByLabel("コーチに送るリンク").inputValue();

  const coach = await otherDevice(browser);
  await register(coach, coachLink, "投手 コーチ");
  await expect(coach.getByText("担当選手はまだいません")).toBeVisible();
  await expect(coach.getByRole("link", { name: "管理", exact: true })).toBeHidden();

  // 使用済みのリンク
  const stranger = await otherDevice(browser);
  await stranger.goto(coachLink);
  await expect(stranger.getByText("このリンクは使えません")).toBeVisible();

  // 選手は名前だけで登録し、保護者の同意を待つ
  const name = `見本 ${randomUUID().slice(0, 8)}`;
  await coach.getByRole("link", { name: "選手を登録する" }).click();
  await coach.getByRole("button", { name: "選手を登録する" }).click();
  await expect(coach.getByText("氏名を入力してください。")).toBeVisible();
  await coach.getByLabel("氏名").fill(name);
  await coach.getByRole("button", { name: "選手を登録する" }).click();
  await expect(coach.getByRole("heading", { name, exact: true })).toBeVisible();
  await expect(coach.getByText("保護者の同意待ちです")).toBeVisible();
  await expect(coach.getByRole("link", { name: "練習メニューを作成する" })).toBeHidden();
  await expect(coach.getByRole("button", { name: "課題を追加する" })).toBeHidden();
  const playerUrl = coach.url();
  await coach.goto(`${playerUrl}/assign`);
  await expect(coach.getByText("ページが見つかりません")).toBeVisible();
  await coach.goto(playerUrl);
  await coach.getByRole("button", { name: "保護者の招待リンクを発行する" }).click();
  const guardianLink = await coach.getByLabel(`${name}さんの保護者に送るリンク`).inputValue();
  await expectNoSidewaysScroll(coach);

  // 保護者は別の端末で登録し、説明を読んで同意するまで先へ進めない
  const guardian = await otherDevice(browser);
  await register(guardian, guardianLink, "保護者 花子");
  await expect(guardian.getByText("はじめに読んでください")).toBeVisible();
  await expect(guardian.getByRole("link", { name: "プロフィール" })).toBeHidden();
  await expect(guardian.getByRole("button", { name: "同意する" })).toBeDisabled();
  await expectNoSidewaysScroll(guardian);
  await guardian.goto(`/family/profile/edit?player=${playerUrl.split("/").at(-1)}`);
  await expect(guardian.getByText("はじめに読んでください")).toBeVisible();
  await guardian.getByRole("checkbox", { name: /説明を読み/ }).check();
  await guardian.getByRole("button", { name: "同意する" }).click();

  // プロフィールは、不足があると保存できず、入力した内容は残る
  await guardian.getByRole("link", { name: "プロフィールを入力する" }).click();
  await guardian.getByLabel("身長").fill("150");
  await guardian.getByRole("button", { name: "変更を保存する" }).click();
  await expect(guardian.getByText("ポジションを1つ以上選んでください。")).toBeVisible();
  await expect(guardian.getByText("目標球速を入力してください。")).toBeVisible();
  await expect(guardian.getByLabel("身長")).toHaveValue("150");
  await expectNoSidewaysScroll(guardian);
  await guardian.getByRole("checkbox", { name: "投手" }).check();
  await guardian.getByRole("radio", { name: "右投げ" }).check();
  await guardian.getByRole("radio", { name: "左打ち" }).check();
  await guardian.getByLabel("体重").fill("42.5");
  await guardian.getByLabel("現在の球速").fill("90");
  await guardian.getByLabel("目標球速").fill("100");
  await guardian.getByRole("button", { name: "変更を保存する" }).click();
  await expect(guardian.getByText("42.5 kg")).toBeVisible();
  await coach.reload();

  // 課題の追加と削除
  await coach.getByText("新しい課題を書く").click();
  const newIssue = coach.getByLabel("課題の内容").last();
  for (const description of ["上半身が早く開く", "消す課題"]) {
    await newIssue.fill(description);
    await coach.getByRole("button", { name: "課題を追加する" }).click();
    await expect(coach.getByRole("listitem").filter({ hasText: description })).toBeVisible();
    await expect(newIssue).toHaveValue("");
  }
  const unwanted = coach.getByRole("listitem").filter({ hasText: "消す課題" });
  await unwanted.getByText("編集・タグ付け").click();
  await unwanted.getByRole("button", { name: "この課題を削除する" }).click();
  await coach.getByRole("button", { name: "削除する", exact: true }).click();
  await expect(coach.getByRole("listitem").filter({ hasText: "消す課題" })).toHaveCount(0);

  await expectNoSidewaysScroll(coach);
  // 上の帯と盤面の間に、すき間がない
  const [header, board] = await Promise.all([
    coach.locator(".site-header").boundingBox(),
    coach.locator(".board").boundingBox(),
  ]);
  expect(board!.y).toBeCloseTo(header!.y + header!.height, 0);

  // 配信。未選択では止まる
  await coach.getByRole("link", { name: "練習メニューを作成する" }).click();
  await coach.getByRole("button", { name: `${name}さんに配信する` }).click();
  await expect(coach.getByText("練習メニューを1つ以上選んでください。")).toBeVisible();
  await expect(
    coach.getByRole("group", { name: "練習メニュー" }).getByRole("checkbox").first(),
  ).toBeFocused();
  await coach.getByRole("checkbox", { name: /ヒップヒンジ/ }).check();
  await coach.getByRole("checkbox", { name: /片ひざ立ちスロー/ }).check();
  await expect(coach.getByText("2件を選択中")).toBeVisible();
  await coach.getByRole("radio", { name: "2週間" }).check();
  await expect(coach.getByText(`〜${formatDate(dateFromToday(13))}`)).toBeVisible();
  await coach.getByLabel(/コメントを書く/).fill("ゆっくり、\nていねいに。");
  await expectNoSidewaysScroll(coach);
  await coach.getByRole("button", { name: `${name}さんに配信する` }).click();
  await expect(coach.getByText("練習メニューを配信しました。")).toBeVisible();

  await guardian.goto("/family");
  await expect(guardian.getByRole("heading", { name: `${name}さんの練習` })).toBeVisible();
  await expect(guardian.getByText("ていねいに。")).toBeVisible();
  await expectNoSidewaysScroll(guardian);
  await guardian.getByRole("link", { name: /ヒップヒンジ/ }).click();
  await expect(guardian.getByText("おしりを後ろに引く")).toBeVisible();
  await guardian.getByRole("link", { name: "いまの練習" }).click();

  // 保護者は基本情報を編集でき、課題は見るだけ
  await guardian.getByRole("link", { name: "プロフィール" }).click();
  await expect(guardian.getByText("上半身が早く開く")).toBeVisible();
  await expect(guardian.getByRole("button", { name: "課題を追加する" })).toBeHidden();
  await guardian.getByRole("link", { name: "プロフィールを編集する" }).click();
  await expect(guardian.getByRole("radio", { name: "左打ち" })).toBeChecked();
  await guardian.getByLabel("身長").fill("152");
  await guardian.getByRole("button", { name: "変更を保存する" }).click();
  await expect(guardian.getByText("152 cm")).toBeVisible();
  await expectNoSidewaysScroll(guardian);

  // 重なる配信は止まり、取り消すと配信し直せる
  await coach.getByRole("link", { name: "練習メニューを作成する" }).click();
  await coach.getByRole("checkbox", { name: /ヒップヒンジ/ }).check();
  await coach.getByRole("button", { name: `${name}さんに配信する` }).click();
  await expect(coach.getByText("の配信と重なっています")).toBeVisible();
  await coach.getByRole("link", { name: new RegExp(name) }).click();
  await coach.getByRole("button", { name: "配信を取り消す" }).click();
  await coach.getByRole("button", { name: "取り消す", exact: true }).click();
  await expect(coach.getByText("配信を取り消しました。")).toBeVisible();
  await guardian.goto("/family");
  await expect(guardian.getByText("いまの練習メニューはありません")).toBeVisible();
  await coach.getByRole("link", { name: "練習メニューを作成する" }).click();
  await coach.getByRole("checkbox", { name: /ヒップヒンジ/ }).check();
  await coach.getByRole("button", { name: `${name}さんに配信する` }).click();
  await expect(coach.getByText("練習メニューを配信しました。")).toBeVisible();

  // 管理者は全選手を見られる
  await page.goto("/admin");
  await page.getByRole("link", { name: new RegExp(name) }).click();
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  await expect(page.getByText("保護者 花子")).toBeVisible();
  await page.getByText("過去の配信を開く").click();
  await expect(page.getByText("取り消した配信")).toBeVisible();
  await expectNoSidewaysScroll(page);
});

test("未ログインはログイン画面へ移り、ログイン後に元の画面へ戻る", async ({ page }) => {
  for (const path of ["/", "/coach", "/family/history", "/admin"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login/);
  }
  const coach = await createUser("戻るコーチ", ["coach"]);
  await page.goto("/coach/players/new");
  await page.getByLabel("メールアドレス").fill(coach.email);
  await page.getByLabel("パスワード").fill("wrong-password");
  await page.getByRole("button", { name: "ログインする" }).click();
  await expect(page.getByText("一致しません")).toBeVisible();
  await page.getByLabel("パスワード").fill(PASSWORD);
  await page.getByRole("button", { name: "ログインする" }).click();
  await expect(page).toHaveURL(/\/coach\/players\/new$/);
  await page.getByRole("button", { name: "ログアウト" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/coach");
  await expect(page).toHaveURL(/\/login/);
});

test("URLを直接開いても、関わりのない選手は表示されない", async ({ page, browser }) => {
  const [owner, otherCoach, guardian, otherGuardian] = await Promise.all([
    createUser("担当", ["coach"]),
    createUser("担当外", ["coach", "admin"]),
    createUser("保護者", ["guardian"]),
    createUser("別の保護者", ["guardian"]),
  ]);
  const secret = `秘密の選手${randomUUID().slice(0, 6)}`;
  const player = await createPlayer(secret, { coach: owner, guardian });
  await createPlayer("別の子", { guardian: otherGuardian });
  const item = await insertAssignment(player, owner, 0);

  // 管理者を兼ねるコーチでも、担当外の選手はコーチ画面で操作できない
  await login(page, otherCoach);
  for (const path of ["", "/videos", "/photos", "/info", "/edit", "/assign", "/history"]) {
    await page.goto(`/coach/players/${player}${path}`);
    await expect(page.getByText("ページが見つかりません")).toBeVisible();
  }
  const family = await otherDevice(browser);
  await login(family, otherGuardian);
  await family.goto(`/family?player=${player}`);
  await expect(family.getByRole("heading", { name: "別の子さんの練習" })).toBeVisible();
  await expect(family.getByText(secret)).toBeHidden();
  await family.goto(`/family/menus/${item}`);
  await expect(family.getByText("このメニューは、いま表示できません")).toBeVisible();
  await family.goto(`/family/profile/edit?player=${player}`);
  await expect(family.getByText("ページが見つかりません")).toBeVisible();
  for (const path of ["/coach", "/admin", `/admin/players/${player}`]) {
    await family.goto(path);
    await expect(family).toHaveURL(/\/family$/);
  }
});

test("保護者は2人の子を切り替え、履歴を見られる", async ({ page }) => {
  const coach = await createUser("コーチ", ["coach"]);
  const guardian = await createUser("二児の親", ["guardian"]);
  const first = await createPlayer("一郎", { coach, guardian });
  await createPlayer("二郎", { coach, guardian });
  await insertAssignment(first, coach, -20);
  await insertAssignment(first, coach, -10, true);
  await insertAssignment(first, coach, 3);

  await login(page, guardian);
  await page.getByRole("link", { name: "一郎" }).click();
  await expect(page.getByText("いまの練習メニューはありません")).toBeVisible();
  await expect(
    page.getByText(`${formatDate(dateFromToday(3))}から、新しいメニューが2つ始まります。`),
  ).toBeVisible();
  await page.getByRole("link", { name: "これまで" }).click();
  await expect(page.getByText("配信-20")).toBeVisible();
  await expect(page.getByText("配信-10取消")).toBeHidden();
  await expect(page.getByText("配信3")).toBeHidden();
  await page.getByRole("main").getByRole("listitem").getByRole("link").first().click();
  await expect(page.getByText("やり方")).toBeVisible();
  await page.getByRole("link", { name: "これまで" }).click();
  await page.getByRole("link", { name: "二郎" }).click();
  await expect(page.getByText("過去の配信はまだありません。")).toBeVisible();

  await page.getByRole("button", { name: "ログアウト" }).click();
  await login(page, coach);
  await page.getByRole("link", { name: /一郎/ }).click();
  await page.getByRole("link", { name: "過去の配信を見る" }).click();
  await expect(page.getByText("配信-10取消")).toBeVisible();
  await expect(page.getByText("配信-20")).toBeVisible();
});

test("登録済みの保護者が、2人目の招待を今のアカウントで受け取る", async ({ page }) => {
  const coach = await createUser("コーチ", ["coach"]);
  const guardian = await createUser("保護者", ["guardian"]);
  await createPlayer("上の子", { coach, guardian });
  const second = await createPlayer("下の子", { coach });
  const { token, hash } = newToken();
  await coach.client.rpc("create_invitation", {
    p_token_hash: hash,
    p_kind: "guardian",
    p_player_id: second,
  });
  await page.goto(`/invite/${token}`);
  await page.getByLabel("お名前").fill("保護者");
  await page.getByLabel("メールアドレス").fill(guardian.email);
  await page.getByLabel("新しいパスワード").fill(PASSWORD);
  await page.getByRole("button", { name: "アカウントを作成する" }).click();
  await expect(page.getByText("登録済みのメールアドレスです。")).toBeVisible();
  await page.getByRole("link", { name: "ログインして受け取る" }).click();
  await expect(page.getByRole("heading", { name: "ログイン" })).toBeVisible();
  await page.getByLabel("メールアドレス").fill(guardian.email);
  await page.getByLabel("パスワード").fill(PASSWORD);
  await page.getByRole("button", { name: "ログインする" }).click();
  await page.getByRole("button", { name: "招待を受け取る" }).click();
  await expect(page.getByRole("link", { name: "下の子" })).toBeVisible();
  await expect(page.getByRole("link", { name: "上の子" })).toBeVisible();
});

test("コーチが保護者用のリンクを開くと注意が出て、受け取ると保護者の画面へ移る", async ({
  page,
}) => {
  const coach = await createUser("親でもあるコーチ", ["coach"]);
  const player = await createPlayer("わが子", { coach });
  const { token, hash } = newToken();
  await coach.client.rpc("create_invitation", {
    p_token_hash: hash,
    p_kind: "guardian",
    p_player_id: player,
  });
  await login(page, coach);
  await page.goto(`/invite/${token}`);
  await expect(page.getByText("これは保護者用のリンクです")).toBeVisible();
  await page.getByRole("button", { name: "招待を受け取る" }).click();
  await expect(page.getByRole("heading", { name: "わが子さんの練習" })).toBeVisible();
  await expect(page.getByRole("link", { name: "保護者・選手" })).toBeVisible();
  await expect(page.getByRole("link", { name: "コーチ", exact: true })).toBeVisible();
});

test("期限切れの招待は使えず、パスワードは再設定リンクで変更できる", async ({ page, browser }) => {
  const expired = newToken();
  await admin
    .from("invitations")
    .insert({ token_hash: expired.hash, kind: "coach", expires_at: dateFromToday(-1) });
  await page.goto(`/invite/${expired.token}`);
  await expect(page.getByText("このリンクは使えません")).toBeVisible();

  const coach = await createUser("コーチ", ["coach"]);
  const guardian = await createUser("忘れた保護者", ["guardian"]);
  await createPlayer("選手", { coach, guardian });
  await login(page, coach);
  await page.getByRole("link", { name: /投手/ }).click();
  await page.getByRole("link", { name: "情報", exact: true }).click();
  await page.getByRole("button", { name: "パスワード再設定リンクを発行する" }).click();
  const link = await page.getByLabel("忘れた保護者さんに送るリンク").inputValue();

  const phone = await otherDevice(browser);
  await phone.goto(link);
  await phone.getByLabel("新しいパスワード").fill("new-password-2");
  await phone.getByRole("button", { name: "パスワードを変更する" }).click();
  await expect(phone.getByText("パスワードを変更しました。")).toBeVisible();
  await login(phone, guardian, "new-password-2");
  await phone.goto(link);
  await expect(phone.getByText("このリンクは使えません")).toBeVisible();
});
