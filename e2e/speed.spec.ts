import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { todayInTokyo } from "../src/lib/assignments";
import { admin, createPlayer, createUser } from "../tests/local-supabase";
import { login } from "./helpers";

const LIMIT_MS = 3000;
const WEEKS = 26;

const addDays = (date: string, days: number) =>
  new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10);

async function insert(table: string, rows: object[]) {
  const { data, error } = await admin
    .from(table as never)
    .insert(rows as never)
    .select("*");
  if (error) throw new Error(`${table}: ${error.message}`);
  return data as unknown as { id: string }[];
}

/** 圧縮後の写真と同じくらいの重さの画像 */
async function makePhoto(page: Page): Promise<Blob> {
  const base64 = await page.evaluate(() => {
    const canvas = Object.assign(document.createElement("canvas"), { width: 900, height: 1200 });
    const context = canvas.getContext("2d")!;
    const image = context.createImageData(900, 1200);
    for (let i = 0; i < image.data.length; i++) {
      image.data[i] = i % 4 === 3 ? 255 : 100 + Math.random() * 60;
    }
    context.putImageData(image, 0, 0);
    return canvas.toDataURL("image/jpeg", 0.6).split(",")[1]!;
  });
  return new Blob([Buffer.from(base64, "base64")], { type: "image/jpeg" });
}

test("選手10人・半年分のデータで、主な画面が3秒以内に表示される", async ({ page }) => {
  test.setTimeout(180_000);
  const [manager, coach, guardian] = await Promise.all([
    createUser("管理者", ["admin"]),
    createUser("コーチ", ["coach"]),
    createUser("保護者", ["guardian"]),
  ]);
  const { data: menus } = await admin.from("training_menus").select("id").limit(5);
  const players = await Promise.all(
    Array.from({ length: 10 }, (_, index) =>
      createPlayer(`速さ${index}`, { coach, guardian: index < 2 ? guardian : undefined }),
    ),
  );
  const today = todayInTokyo();
  const assignments = await insert(
    "training_assignments",
    players.flatMap((player_id) =>
      Array.from({ length: WEEKS }, (_, week) => ({
        player_id,
        coach_id: coach.id,
        start_date: addDays(today, -7 * week),
        end_date: addDays(today, -7 * week + 6),
        comment: "ゆっくり、ていねいに。".repeat(5),
      })),
    ),
  );
  await Promise.all([
    insert(
      "training_assignment_items",
      assignments.flatMap(({ id }) =>
        menus!.map((menu, position) => ({ assignment_id: id, menu_id: menu.id, position })),
      ),
    ),
    insert(
      "player_issues",
      players.flatMap((player_id) =>
        Array.from({ length: 8 }, (_, index) => ({
          player_id,
          category: index % 2 ? "physical" : "technical",
          description: `課題${index}`,
        })),
      ),
    ),
    insert(
      "video_submissions",
      players.flatMap((player_id) =>
        menus!.flatMap(({ id: menu_id }) =>
          Array.from({ length: WEEKS }, () => ({
            player_id,
            menu_id,
            feedback: "前より良くなっています。".repeat(5),
            feedback_at: new Date().toISOString(),
          })),
        ),
      ),
    ),
    insert(
      "photo_consents",
      players.map((player_id) => ({ player_id, version: 1 })),
    ),
  ]);
  const sessions = (await insert(
    "photo_sessions",
    players.flatMap((player_id) =>
      Array.from({ length: 6 }, (_, month) => ({
        player_id,
        taken_on: addDays(today, -30 * month),
        evaluation: "姿勢が安定してきました。",
        evaluated_at: new Date().toISOString(),
      })),
    ),
  )) as { id: string; player_id: string }[];
  await page.goto("/login");
  const photo = await makePhoto(page);
  const photos = sessions
    .filter(({ player_id }) => player_id === players[0])
    .flatMap(({ id }) =>
      (["front", "side", "back"] as const).map((angle) => ({
        session_id: id,
        angle,
        storage_path: `${players[0]}/${randomUUID()}.jpg`,
      })),
    );
  await Promise.all(
    photos.map(async ({ storage_path }) => {
      const { error } = await admin.storage.from("photos").upload(storage_path, photo);
      expect(error).toBeNull();
    }),
  );
  await insert("body_photos", photos);

  // 少し遅いスマホと回線を想定する（往復150ミリ秒、下り1.6Mbps、処理の速さ4分の1）
  const cdp = await page.context().newCDPSession(page);
  const slow = async (on: boolean) => {
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: on ? 150 : 0,
      downloadThroughput: on ? 200_000 : -1,
      uploadThroughput: on ? 94_000 : -1,
    });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: on ? 4 : 1 });
  };
  const child = players[0]!;
  const screens = [
    [coach, "/coach", `/coach/players/${child}`, `/coach/players/${child}/assign`],
    [
      coach,
      `/coach/players/${child}/history`,
      `/coach/players/${child}/photos`,
      `/coach/players/${child}/messages`,
      `/coach/players/${child}/info`,
    ],
    [
      coach,
      `/coach/players/${child}/videos/${menus![0]!.id}`,
      "/coach/menus",
      "/coach/videos",
      "/coach/tags",
    ],
    [guardian, "/family", "/family/history", "/family/videos", "/family/photos", "/family/profile"],
    [manager, "/admin", `/admin/players/${child}`, "/admin/menus"],
  ] as const;
  const slowest: string[] = [];
  for (const [user, ...paths] of screens) {
    await page.context().clearCookies();
    await login(page, user);
    for (const path of paths) {
      await slow(true);
      const started = Date.now();
      await page.goto(path, { waitUntil: "commit" });
      // 見出しと中身が出て、使い始められるまで
      await expect(page.locator("main h1").first()).toBeVisible();
      await page.waitForLoadState("domcontentloaded");
      const shown = Date.now() - started;
      console.log(`${path.replace(child, "選手")}: ${shown}ms`);
      if (path.endsWith("/photos")) {
        const first = page.locator("main img").first();
        await first.scrollIntoViewIfNeeded();
        await expect
          .poll(() => first.evaluate((image: HTMLImageElement) => image.complete), {
            timeout: 20_000,
            intervals: [100],
          })
          .toBe(true);
        console.log(`  最初の写真まで ${Date.now() - started}ms`);
      }
      if (shown > LIMIT_MS) slowest.push(`${path} ${shown}ms`);
      await slow(false);
    }
  }
  expect(slowest).toEqual([]);
});
