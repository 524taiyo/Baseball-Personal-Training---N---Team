import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { admin, createPlayer, createUser } from "../tests/local-supabase";
import { expectNoSidewaysScroll, login, otherDevice } from "./helpers";

test("届いたお知らせが画面の下に出て、押すとその画面が開き、一覧からも探せる", async ({
  page,
  browser,
}) => {
  const key = randomUUID().slice(0, 6);
  const [coach, guardian] = await Promise.all([
    createUser(`田中${key}`, ["coach"]),
    createUser("保護者", ["guardian"]),
  ]);
  const player = await createPlayer(`選手${key}`, { coach, guardian });
  const coachPage = await otherDevice(browser);
  await Promise.all([login(page, guardian), login(coachPage, coach)]);
  const popup = page.getByRole("region", { name: "新しいお知らせ" });
  const bell = page.getByRole("banner").getByRole("link", { name: /^お知らせ/ });
  await expect(bell).toHaveAccessibleName("お知らせ");
  await expect(popup).toHaveCount(0);

  const send = async (body: string) => {
    await coachPage.goto(`/coach/players/${player}/messages`);
    await coachPage.getByLabel(/への連絡$/).fill(body);
    await coachPage.getByRole("button", { name: "連絡を送る" }).click();
    await expect(coachPage.getByText("連絡を送りました。")).toBeVisible();
  };
  const saved = async (count: number) =>
    expect
      .poll(async () => {
        const { data } = await admin.from("notices").select("id").eq("user_id", guardian.id);
        return data!.length;
      })
      .toBe(count);

  // 開いたままでも、通知が届いたら出る（sw.js からの合図のかわり）
  await send("1通目");
  await saved(1);
  await page.evaluate(() => navigator.serviceWorker.dispatchEvent(new Event("message")));
  await expect(popup.getByText(`田中${key}コーチから`)).toBeVisible();
  await expect(bell).toHaveAccessibleName("お知らせ（未読1件）");
  await page.setViewportSize({ width: 320, height: 640 });
  await expectNoSidewaysScroll(page);
  await page.setViewportSize({ width: 375, height: 812 });
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/popup.png` });

  // 押すとその画面が開き、既読になる
  await popup.getByRole("link").click();
  await expect(page.getByText("1通目")).toBeVisible();
  await expect(bell).toHaveAccessibleName("お知らせ");
  await expect(popup).toHaveCount(0);

  // 閉じると、読み込み直しても出ないが、一覧には未読で残る。次に届いた分はまた出る
  await page.goto("/family");
  await send("2通目");
  await saved(2);
  await page.reload();
  await popup.getByRole("button", { name: "閉じる" }).click();
  await expect(popup).toHaveCount(0);
  await page.reload();
  await expect(bell).toHaveAccessibleName("お知らせ（未読1件）");
  await expect(popup).toHaveCount(0);
  await send("3通目");
  await saved(3);
  await page.reload();
  await expect(popup.getByRole("listitem")).toHaveCount(1);
  await bell.click();
  await expect(page.getByRole("heading", { name: "お知らせ" })).toBeVisible();
  await expect(page.getByText("未読", { exact: true })).toHaveCount(2);
  await expect(popup).toHaveCount(0);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/notices.png` });
  await page.getByRole("button", { name: "すべて既読にする" }).click();
  await expect(page.getByText("未読", { exact: true })).toHaveCount(0);
  await expect(bell).toHaveAccessibleName("お知らせ");
  await coachPage.context().close();
});
