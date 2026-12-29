"use server";

import { revalidatePath } from "next/cache";
import { validateMessage } from "@/lib/messages";
import { notifyCoaches, notifyFamily } from "@/lib/push";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";

export type MessageState = { error?: string; savedAt?: number };

export async function sendMessage(
  playerId: string,
  coachId: string,
  _: MessageState,
  form: FormData,
): Promise<MessageState> {
  const body = String(form.get("body") ?? "").trim();
  const error = validateMessage(body);
  if (error) return { error };
  const viewer = await getViewer();
  if (!viewer) return { error: "ログインし直してから、もう一度お試しください。" };
  const supabase = await createClient();
  const sent = await supabase.rpc("send_message", {
    p_player_id: playerId,
    p_coach_id: coachId,
    p_body: body,
  });
  if (sent.error?.code === "42501") {
    return { error: "送れませんでした。担当コーチが変わったか、指導が終了した可能性があります。" };
  }
  if (sent.error) return { error: "送れませんでした。もう一度お試しください。" };
  if (viewer.id === coachId) notifyFamily(playerId, viewer, { kind: "message", coachId });
  else notifyCoaches(playerId, viewer.id, { kind: "message", coachId });
  revalidatePath("/", "layout");
  return { savedAt: Date.now() };
}

export async function markMessagesRead(playerId: string, coachId: string, until: string) {
  const supabase = await createClient();
  await supabase.rpc("mark_messages_read", {
    p_player_id: playerId,
    p_coach_id: coachId,
    p_until: until,
  });
  revalidatePath("/", "layout");
}
