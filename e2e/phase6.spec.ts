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
  await page.getByText("課題の文章や声で探す").click();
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
  await expect(page.getByText("1件のメニューを表示中", { exact: true })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: drill })).toBeVisible();
  await expect(page.getByText("0件を選択中")).toBeVisible();
  await expectNoSidewaysScroll(page);
  await chip.uncheck();
  await expect(page.getByText("1件のメニューを表示中", { exact: true })).toHaveCount(0);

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
  await page.getByText("課題の文章や声で探す").click();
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
  await expect(page.getByText("1件のメニューを表示中", { exact: true })).toBeVisible();
});

test("話した内容が、元の文章の後ろに文字で入る", async ({ page, request }) => {
  const { coach, player } = await setUp();
  await page.clock.install();
  await login(page, coach);
  await page.goto(`/coach/players/${player}/assign`);
  await page.getByText("課題の文章や声で探す").click();
  const field = page.getByLabel("課題からAIで探す");
  await field.fill("軸足が弱い");
  await expect(page.getByText("名前を言わないでください。")).toBeVisible();

  await page.getByRole("button", { name: "話して入力" }).click();
  await expect(page.getByText("録音しています。")).toBeVisible();
  await expect(page.getByText(/残り(29|28)秒/)).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.getByRole("button", { name: "止める" }).click();
  await expect(field).toHaveValue("軸足が弱い\n話した課題");
  // 自動では検索しない
  await expect(page.getByText(/AIがタグを/)).toHaveCount(0);
  const received = (await (await request.get("http://localhost:3101")).json()) as string[];
  expect(received.at(-1)).toMatch(/^音声RIFF[1-3]秒$/);

  // 30秒で自動的に止まる
  await page.getByRole("button", { name: "話して入力" }).click();
  await expect(page.getByText(/残り(29|28)秒/)).toBeVisible();
  await page.clock.fastForward(30_000);
  await expect(field).toHaveValue("軸足が弱い\n話した課題\n話した課題");

  runSql("update private.ai_usage set voice_count = 200");
  await page.getByRole("button", { name: "話して入力" }).click();
  await expect(page.getByText(/残り(29|28)秒/)).toBeVisible();
  await page.getByRole("button", { name: "止める" }).click();
  await expect(page.getByText("音声入力は1日の上限まで使いました。")).toBeVisible();
  await expect(field).toHaveValue("軸足が弱い\n話した課題\n話した課題");
});

test("マイクが使えない・声が入っていないときは、理由が出て入力が残る", async ({ page }) => {
  const { coach, player } = await setUp();
  await login(page, coach);
  await page.goto(`/coach/players/${player}/assign`);
  await page.getByText("課題の文章や声で探す").click();
  const field = page.getByLabel("課題からAIで探す");
  await field.fill("軸足が弱い");

  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException("", "NotAllowedError"));
  });
  await page.getByRole("button", { name: "話して入力" }).click();
  await expect(page.getByText("マイクが許可されていません。")).toBeVisible();

  // 音が届かない録音と、無音が届く録音
  for (const silence of [false, true]) {
    await page.evaluate((withSilence) => {
      navigator.mediaDevices.getUserMedia = async () => {
        const context = new AudioContext();
        const output = context.createMediaStreamDestination();
        if (withSilence) {
          const source = new ConstantSourceNode(context, { offset: 0 });
          source.connect(output);
          source.start();
          await context.resume();
        }
        return output.stream;
      };
    }, silence);
    await page.getByRole("button", { name: "話して入力" }).click();
    await expect(page.getByText(/残り(29|28)秒/)).toBeVisible();
    await page.getByRole("button", { name: "止める" }).click();
    await expect(page.getByText("声を録音できませんでした。")).toBeVisible();
  }
  await expect(field).toHaveValue("軸足が弱い");
});
