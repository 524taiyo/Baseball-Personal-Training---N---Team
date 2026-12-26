import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { admin, createPlayer, createUser, runSql } from "../tests/local-supabase";
import { expectNoSidewaysScroll, login } from "./helpers";

test.describe.configure({ mode: "serial" });
test.beforeAll(() => {
  runSql("delete from private.ai_usage");
});
test.afterAll(() => {
  runSql("delete from private.ai_usage");
});

async function setUp() {
  const key = randomUUID().slice(0, 6);
  const [coach, guardian] = await Promise.all([
    createUser("コーチ", ["coach"]),
    createUser(`保護${key}`, ["guardian"]),
  ]);
  const name = `小西${key}`;
  const player = await createPlayer(name, { coach, guardian });
  // 担当していない選手の名前も伏せる
  const other = `別人${key}`;
  await createPlayer(other);
  const tag = `検証${key}`;
  const drill = `ドリル${key}`;
  const { data: tagRow } = await admin.from("tags").insert({ name: tag }).select("id").single();
  const { data: menu } = await admin
    .from("training_menus")
    .insert({ name: drill, category: "technical", purpose: "目的", instructions: ["方法"] })
    .select("id")
    .single();
  await admin.from("training_menu_tags").insert({ menu_id: menu!.id, tag_id: tagRow!.id });
  const issue = `体の${tag}が早い`;
  await admin
    .from("player_issues")
    .insert({ player_id: player, category: "technical", description: issue });
  return { coach, guardian, name, other, player, tag, drill, issue };
}

test("課題の文章からタグを選び、コーチが直して、自分で配信する", async ({ page, request }) => {
  const { coach, guardian, name, other, player, tag, drill, issue } = await setUp();
  await login(page, coach);
  await page.goto(`/coach/players/${player}/assign`);
  const search = page.getByRole("button", { name: "AIで探す" });
  const field = page.getByLabel("課題からAIで探す");

  await search.click();
  await expect(page.getByText("課題を入力してください。")).toBeVisible();

  await page.getByRole("button", { name: issue }).click();
  await expect(field).toHaveValue(issue);
  await search.click();
  await expect(page.getByText("AIがタグを1件選びました。")).toBeVisible();
  const chip = page.getByRole("checkbox", { name: tag, exact: true });
  await expect(chip).toBeChecked();
  await expect(page.getByText("1件のメニューを表示中")).toBeVisible();
  await expect(page.getByRole("checkbox", { name: drill })).toBeVisible();
  await expect(page.getByText("0件を選択中")).toBeVisible();
  await expectNoSidewaysScroll(page);
  await chip.uncheck();
  await expect(page.getByText("1件のメニューを表示中")).toHaveCount(0);

  // 登録済みの名前は、担当外の選手や保護者のものも送らない
  await field.fill(`${name}と${other}と${guardian.name}とけんちゃんは${tag}が早い`);
  await search.click();
  await expect(chip).toBeChecked();
  const received = (await (await request.get("http://localhost:3101")).json()) as string[];
  const sent = received.at(-1)!;
  expect(sent).toContain(tag);
  for (const personal of [name, other, guardian.name, "けんちゃん"]) {
    expect(sent).not.toContain(personal);
  }

  const { count } = await admin
    .from("training_assignments")
    .select("id", { count: "exact", head: true })
    .eq("player_id", player);
  expect(count).toBe(0);
});

test("合うタグがない・AIが使えない・上限のときも、入力が残り手動で探せる", async ({ page }) => {
  const { coach, player, tag } = await setUp();
  await login(page, coach);
  await page.goto(`/coach/players/${player}/assign`);
  const search = page.getByRole("button", { name: "AIで探す" });
  const field = page.getByLabel("課題からAIで探す");

  await field.fill("今日の天気");
  await search.click();
  await expect(page.getByText("合うタグが見つかりませんでした。")).toBeVisible();

  await field.fill("故障した");
  await search.click();
  await expect(page.getByText("AIで探せませんでした。")).toBeVisible();
  await expect(field).toHaveValue("故障した");

  runSql("update private.ai_usage set count = 200");
  await field.fill(tag);
  await search.click();
  await expect(page.getByText("AIは1日の上限まで使いました。")).toBeVisible();
  await page.getByText("メニューを絞り込む").click();
  await page.getByRole("checkbox", { name: tag, exact: true }).check();
  await expect(page.getByText("1件のメニューを表示中")).toBeVisible();
});
