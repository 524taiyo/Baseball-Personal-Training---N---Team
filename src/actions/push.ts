"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { getT } from "@/lib/i18n/server";
import { removeLine } from "@/lib/line";
import { parsePushSubscription } from "@/lib/notices";
import { addDevice, removeDevice, sendPush } from "@/lib/push";
import { getViewer } from "@/lib/viewer";

export async function turnOnPush(subscription: unknown): Promise<boolean> {
  const viewer = await getViewer();
  const device = parsePushSubscription(subscription);
  if (!viewer || !device || !(await addDevice(viewer.id, device))) return false;
  await sendPush([viewer.id], {
    title: "BASE ONE",
    body: (await getT())("この端末で通知を受け取れます。"),
    url: "/",
  });
  revalidatePath("/", "layout");
  return true;
}

export async function turnOffPush(): Promise<void> {
  await removeDevice();
  revalidatePath("/", "layout");
}

export async function turnOffLine(): Promise<void> {
  const viewer = await getViewer();
  if (viewer) await removeLine(viewer.id);
  revalidatePath("/notifications");
}

/** 案内を30日間出さない */
export async function hidePushPrompt(): Promise<void> {
  (await cookies()).set("push_later", "1", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 30 * 24 * 60 * 60,
  });
  revalidatePath("/", "layout");
}
