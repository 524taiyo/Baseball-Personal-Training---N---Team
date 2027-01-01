import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { admin, createPlayer, createUser } from "../tests/local-supabase";
import { expectNoSidewaysScroll, login, otherDevice } from "./helpers";

test("保護者とコーチが1対1で連絡し、ほかのコーチには見えず、管理者は見られる", async ({
  page,
  browser,
}) => {
  test.setTimeout(60_000);
  const key = randomUUID().slice(0, 6);
  const [coach, second, guardian, manager] = await Promise.all([
    createUser(`田中${key}`, ["coach"]),
    createUser(`鈴木${key}`, ["coach"]),
    createUser(`保護者${key}`, ["guardian"]),
    createUser("管理者", ["admin"]),
  ]);
  const name = `選手${key}`;
  const player = await createPlayer(name, { coach, guardian });
  await admin.from("coach_players").insert({ coach_id: second.id, player_id: player });
  const [c, s, m] = await Promise.all([1, 2, 3].map(() => otherDevice(browser)));
  await Promise.all([
    login(page, guardian),
    login(c!, coach),
    login(s!, second),
    login(m!, manager),
  ]);

  // だれでログインしているかが、どの画面でも分かる
  await expect(page.getByRole("banner")).toContainText(`ログイン中：保護者${key}（保護者・選手）`);
  await expect(c!.getByRole("banner")).toContainText(`ログイン中：田中${key}（コーチ）`);

  // 保護者から送る。空では送れない
  await page.goto("/family");
  await page.getByRole("link", { name: "連絡", exact: true }).click();
  await page
    .getByRole("navigation", { name: "コーチの切り替え" })
    .getByRole("link", { name: `田中${key}` })
    .click();
  await expect(page.getByRole("heading", { name: `田中${key}さんとの連絡` })).toBeVisible();
  await expect(page.getByText("連絡はまだありません")).toBeVisible();
  await page.getByRole("button", { name: "連絡を送る" }).click();
  await expect(page.getByText("連絡の内容を入力してください。")).toBeVisible();
  const box = page.getByLabel(`田中${key}さんへの連絡`);
  await box.fill("来週は練習を休みます。");
  await page.getByRole("button", { name: "連絡を送る" }).click();
  await expect(page.getByText("連絡を送りました。")).toBeVisible();
  await expect(box).toHaveValue("");
  const messages = page.getByRole("list", { name: "連絡" }).getByRole("listitem");
  await expect(messages).toHaveCount(1);

  // コーチは一覧から開いて返す。通信が切れても、書いた内容が残る
  await c!.goto("/coach");
  await c!.getByRole("link", { name: new RegExp(`${name}\\s*読む`) }).click();
  await expect(c!.getByText("来週は練習を休みます。")).toBeVisible();
  await expectNoSidewaysScroll(c!);
  const reply = c!.getByLabel(`${name}さんの保護者・選手への連絡`);
  await reply.fill("分かりました。");
  await c!.context().setOffline(true);
  await c!.getByRole("button", { name: "連絡を送る" }).click();
  await expect(c!.getByText(/通信できませんでした。/)).toBeVisible();
  await expect(reply).toHaveValue("分かりました。");
  await c!.context().setOffline(false);
  await c!.getByRole("button", { name: "連絡を送る" }).click();
  await expect(c!.getByText("連絡を送りました。")).toBeVisible();
  if (process.env.SHOTS) await c!.screenshot({ path: `${process.env.SHOTS}/msg-coach.png` });
  await c!.goto("/coach");
  await expect(c!.getByRole("heading", { name: "担当選手" })).toBeVisible();
  await expect(c!.getByRole("heading", { name: "新しい連絡" })).toHaveCount(0);

  // 開いたままの保護者の画面にも、しばらくすると出る
  await expect(messages).toHaveCount(2, { timeout: 25_000 });
  await expectNoSidewaysScroll(page);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/msg-family.png` });
  await expect
    .poll(async () => {
      const left = await admin
        .from("messages")
        .select("id")
        .eq("player_id", player)
        .is("read_at", null);
      return left.data!.length;
    })
    .toBe(0);

  // もう1人の担当コーチには見えない
  await s!.goto(`/coach/players/${player}/messages`);
  await expect(s!.getByText("連絡はまだありません")).toBeVisible();
  await expect(s!.getByText("来週は練習を休みます。")).toHaveCount(0);

  // 管理者は見るだけ
  await m!.goto(`/admin/players/${player}`);
  await m!.getByRole("link", { name: new RegExp(`田中${key}`) }).click();
  await expect(m!.getByText("分かりました。")).toBeVisible();
  await expect(m!.getByRole("textbox")).toHaveCount(0);

  // 担当から外れると、保護者は読めるが送れない
  await admin.from("coach_players").delete().eq("coach_id", coach.id).eq("player_id", player);
  await page.reload();
  await expect(page.getByText("担当が変わったため、このコーチには送れません。")).toBeVisible();
  await expect(messages).toHaveCount(2);
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await c!.goto(`/coach/players/${player}/messages`);
  await expect(c!.getByText("分かりました。")).toHaveCount(0);

  // 連絡が多いときは新しい50件を出し、前の分も開ける
  await admin.from("messages").insert(
    Array.from({ length: 60 }, (_, index) => ({
      player_id: player,
      coach_id: second.id,
      from_coach: true,
      sender_id: second.id,
      body: `連絡${index + 1}番`,
      created_at: new Date(Date.now() - (60 - index) * 60_000).toISOString(),
    })),
  );
  await page.goto("/family");
  await expect(page.getByRole("heading", { name: "コーチから連絡が届いています" })).toBeVisible();
  if (process.env.SHOTS) {
    await page.screenshot({ path: `${process.env.SHOTS}/msg-home.png`, fullPage: true });
  }
  await page.getByRole("link", { name: `鈴木${key}さんの連絡を読む` }).click();
  await expect(messages).toHaveCount(50);
  await expect(page.getByText("連絡60番")).toBeInViewport();
  await page.getByRole("link", { name: "以前の連絡を見る" }).click();
  await expect(messages).toHaveCount(60);
  await Promise.all([c, s, m].map((target) => target!.context().close()));
});
