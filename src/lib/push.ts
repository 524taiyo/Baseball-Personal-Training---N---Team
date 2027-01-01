import "server-only";
import { cookies } from "next/headers";
import { after } from "next/server";
import { generateRequestDetails, generateVAPIDKeys } from "web-push";
import { todayInTokyo } from "@/lib/assignments";
import { siteUrl } from "@/lib/env";
import { translateFor } from "@/lib/i18n/server";
import { sendLine } from "@/lib/line";
import {
  coachNotice,
  familyNotice,
  type CoachEvent,
  type FamilyEvent,
  type Notice,
  type PushSubscriptionInput,
} from "@/lib/notices";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Viewer } from "@/lib/viewer";

/** この端末の登録を指すCookie。ログアウトしたときに、この端末の分だけを止める */
const DEVICE = "push_device";
const DAY_SECONDS = 24 * 60 * 60;

/** 送り主の鍵。なければ作る */
async function getKeys() {
  const admin = createAdminClient();
  const saved = await admin.from("push_keys").select("public_key, private_key").maybeSingle();
  if (saved.error) throw saved.error;
  if (saved.data) return toKeys(saved.data);
  const { publicKey, privateKey } = generateVAPIDKeys();
  // 同時に作られたときは、先に入った方を使う。
  // 同じ読み取りを繰り返すと、Next.js が前の結果（空）を使い回すため、書き込みの結果で受け取る
  const made = await admin.rpc("ensure_push_keys", {
    p_public_key: publicKey,
    p_private_key: privateKey,
  });
  if (made.error) throw made.error;
  return toKeys(made.data);
}

const toKeys = (row: { public_key: string; private_key: string }) => ({
  publicKey: row.public_key,
  privateKey: row.private_key,
});

export const getPushPublicKey = async () => (await getKeys()).publicKey;

/** この端末で、この人の通知を受け取っているか */
export async function isPushOn(userId: string): Promise<boolean> {
  const id = (await cookies()).get(DEVICE)?.value;
  if (!id) return false;
  const { data } = await createAdminClient()
    .from("push_devices")
    .select("id")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  return data !== null;
}

export async function addDevice(userId: string, device: PushSubscriptionInput): Promise<boolean> {
  const { data, error } = await createAdminClient()
    .from("push_devices")
    // 同じ端末を別の人が登録したら、その人の分に置き換える
    .upsert({ user_id: userId, ...device }, { onConflict: "endpoint" })
    .select("id")
    .single();
  if (error) return false;
  (await cookies()).set(DEVICE, data.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 400 * DAY_SECONDS,
  });
  return true;
}

/** この端末への通知を止める。keepFor を渡すと、その人の登録なら残す */
export async function removeDevice(keepFor?: string): Promise<void> {
  const store = await cookies();
  const id = store.get(DEVICE)?.value;
  if (!id) return;
  const removal = createAdminClient().from("push_devices").delete().eq("id", id);
  const { data } = await (keepFor ? removal.neq("user_id", keepFor) : removal).select("id");
  if (!keepFor || data?.length) store.delete(DEVICE);
}

/** 登録した端末すべてに送る。使えなくなった送り先は消す */
export async function sendPush(userIds: string[], notice: Notice): Promise<void> {
  if (userIds.length === 0) return;
  const admin = createAdminClient();
  const { data: devices, error } = await admin
    .from("push_devices")
    .select("id, endpoint, p256dh, auth")
    .in("user_id", userIds);
  if (error) throw error;
  if (devices.length === 0) return;
  const vapidDetails = { subject: siteUrl(), ...(await getKeys()) };
  await Promise.all(
    devices.map(async ({ id, endpoint, p256dh, auth }) => {
      const { hostname } = new URL(endpoint);
      try {
        const { headers, body } = generateRequestDetails(
          { endpoint, keys: { p256dh, auth } },
          JSON.stringify(notice),
          { vapidDetails, TTL: 3 * DAY_SECONDS, urgency: "high" },
        );
        const sent = Object.entries(headers).filter(([name]) => name !== "Content-Length");
        // テストでは、本物の代わりに手元の受け口へ送る
        const fake = process.env.PUSH_TEST_URL;
        const response = await fetch(
          fake ? `${fake}?endpoint=${encodeURIComponent(endpoint)}` : endpoint,
          {
            method: "POST",
            headers: sent.map(([name, value]) => [name, String(value)] as [string, string]),
            body: new Uint8Array(body),
            redirect: "error",
            signal: AbortSignal.timeout(8000),
          },
        );
        if (response.status === 404 || response.status === 410) {
          await admin.from("push_devices").delete().eq("id", id);
        } else if (!response.ok) {
          console.error(`通知を送れませんでした（${hostname} ${response.status}）`);
        }
      } catch (error) {
        console.error(`通知を送れませんでした（${hostname}）`, (error as Error).name);
      }
    }),
  );
}

/** アプリの中のお知らせと通知は全員に、LINEはつないだ人にも送る。片方の失敗で、もう片方を止めない */
async function send(userIds: string[], playerId: string, notice: Notice): Promise<void> {
  if (userIds.length === 0) return;
  // 通知を開いたときに中身があるよう、先にアプリの中のお知らせへ入れる
  const saved = await createAdminClient()
    .from("notices")
    .insert(userIds.map((user_id) => ({ user_id, player_id: playerId, ...notice })));
  if (saved.error) console.error("お知らせを保存できませんでした", saved.error.code);
  const results = await Promise.allSettled([sendPush(userIds, notice), sendLine(userIds, notice)]);
  const failed = results.find((result) => result.status === "rejected");
  if (failed) throw failed.reason;
}

/** 画面の応答を待たせないよう、返した後に送る。失敗しても、元の操作は成功のまま */
function later(task: () => Promise<void>) {
  after(async () => {
    try {
      await task();
    } catch (error) {
      console.error("通知の準備に失敗しました", (error as { code?: string }).code);
    }
  });
}

async function getPlayer(playerId: string) {
  const { data, error } = await createAdminClient()
    .from("players")
    .select(
      "id, name, guardian_players (guardian_id), coach_players (coach_id, profile:profiles (language))",
    )
    .eq("id", playerId)
    .single();
  if (error) throw error;
  return data;
}

/** 保護者・選手へ知らせる。操作の権限は、呼ぶ前にDBが確かめていること */
export function notifyFamily(playerId: string, coach: Viewer, event: FamilyEvent) {
  later(async () => {
    const player = await getPlayer(playerId);
    const guardians = player.guardian_players
      .map(({ guardian_id }) => guardian_id)
      .filter((id) => id !== coach.id);
    const { data, error } = await createAdminClient()
      .from("guardian_players")
      .select("guardian_id, profile:profiles (language)")
      .in("guardian_id", guardians);
    if (error) throw error;
    await Promise.all(
      guardians.map((id) => {
        const own = data.filter(({ guardian_id }) => guardian_id === id);
        // 届く通知も、その人が選んだ言語にする
        const t = translateFor(own[0]?.profile.language ?? "ja");
        const many = own.length > 1;
        return send(
          [id],
          playerId,
          familyNotice(event, coach.name, player, many, todayInTokyo(), t),
        );
      }),
    );
  });
}

/** 担当コーチ全員（連絡は、その相手だけ）へ知らせる。操作の権限は、呼ぶ前にDBが確かめていること */
export function notifyCoaches(playerId: string, senderId: string | undefined, event: CoachEvent) {
  later(async () => {
    const player = await getPlayer(playerId);
    const coaches = player.coach_players.filter(
      ({ coach_id: id }) => id !== senderId && (event.kind !== "message" || id === event.coachId),
    );
    await Promise.all(
      coaches.map(({ coach_id, profile }) =>
        send([coach_id], playerId, coachNotice(event, player, translateFor(profile.language))),
      ),
    );
  });
}
