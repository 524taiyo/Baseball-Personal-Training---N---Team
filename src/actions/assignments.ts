"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  todayInTokyo,
  validateDraft,
  type AssignmentDraft,
  type DraftErrors,
} from "@/lib/assignments";
import { getT } from "@/lib/i18n/server";
import { notifyFamily } from "@/lib/push";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/viewer";

export type DeliverResult = { errors?: DraftErrors; message?: string };

export async function deliverAssignment(
  playerId: string,
  draft: AssignmentDraft,
): Promise<DeliverResult> {
  const viewer = await requireRole("coach");
  const supabase = await createClient();
  // 重なりを禁止するのは、自分の配信どうしだけ
  const existing = await supabase
    .from("training_assignments")
    .select("start_date, end_date, canceled_at")
    .eq("player_id", playerId)
    .eq("coach_id", viewer.id);
  if (existing.error) return { message: "配信できませんでした。もう一度お試しください。" };

  const errors = validateDraft(draft, existing.data, todayInTokyo(), await getT());
  if (Object.keys(errors).length > 0) return { errors };

  const { error } = await supabase.rpc("create_assignment", {
    p_player_id: playerId,
    p_menu_ids: draft.menuIds,
    p_start_date: draft.startDate,
    p_weeks: draft.weeks,
    p_comment: draft.comment,
  });
  // 確認の直後に別の配信が登録された場合は、DBの制約が止める
  if (error?.code === "23P01") {
    return {
      errors: { startDate: "自分のほかの配信と期間が重なっています。期間を変えてください。" },
    };
  }
  if (error?.code === "42501") {
    return {
      message:
        "配信できませんでした。選んだメニューが使えなくなったか、担当の分野が変わった可能性があります。画面を読み込み直してください。",
    };
  }
  if (error) return { message: "配信できませんでした。もう一度お試しください。" };
  notifyFamily(playerId, viewer, { kind: "delivered", startDate: draft.startDate });
  redirect(`/coach/players/${playerId}?delivered=1`);
}

export async function cancelAssignment(playerId: string, assignmentId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("training_assignments")
    .update({ canceled_at: new Date().toISOString() })
    .eq("id", assignmentId)
    .eq("player_id", playerId)
    .is("canceled_at", null)
    .select("id");
  revalidatePath(`/coach/players/${playerId}`);
  return !error && data.length > 0;
}
