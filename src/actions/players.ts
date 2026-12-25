"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Enums } from "@/lib/database.types";
import { hashToken, newInvitationToken } from "@/lib/invitations";
import { categoryLabels, parsePlayer, type PlayerErrors } from "@/lib/player-form";
import { createClient } from "@/lib/supabase/server";

export type PlayerState = { errors?: PlayerErrors; message?: string };

const SAVE_FAILED = "保存できませんでした。時間をおいて、もう一度お試しください。";

export async function createPlayer(_: PlayerState, form: FormData): Promise<PlayerState> {
  const parsed = parsePlayer(form);
  if (parsed.errors) return { errors: parsed.errors };
  const v = parsed.values;
  const supabase = await createClient();
  const { data: playerId, error } = await supabase.rpc("create_player", {
    p_name: v.name,
    p_positions: v.positions,
    p_throws: v.throws,
    p_bats: v.bats,
    p_height_cm: v.height_cm,
    p_weight_kg: v.weight_kg,
    p_current_speed_kmh: v.current_speed_kmh,
    p_target_speed_kmh: v.target_speed_kmh,
    p_injury_notes: v.injury_notes,
  });
  if (error) return { message: SAVE_FAILED };
  redirect(`/coach/players/${playerId}`);
}

export async function updatePlayer(
  playerId: string,
  returnTo: "coach" | "family",
  _: PlayerState,
  form: FormData,
): Promise<PlayerState> {
  const parsed = parsePlayer(form);
  if (parsed.errors) return { errors: parsed.errors };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("players")
    .update(parsed.values)
    .eq("id", playerId)
    .select("id");
  if (error || data.length === 0) return { message: SAVE_FAILED };
  redirect(
    returnTo === "coach" ? `/coach/players/${playerId}` : `/family/profile?player=${playerId}`,
  );
}

export type IssueState = { error?: string; savedAt?: number };

export async function saveIssue(
  playerId: string,
  issueId: string | null,
  _: IssueState,
  form: FormData,
): Promise<IssueState> {
  const category = String(form.get("category") ?? "");
  const description = String(form.get("description") ?? "").trim();
  if (!Object.hasOwn(categoryLabels, category)) return { error: "種類を選んでください。" };
  if (!description) return { error: "課題を入力してください。" };
  if (description.length > 200) return { error: "課題は200文字以内にしてください。" };
  const supabase = await createClient();
  const { error } = await supabase.rpc("save_issue", {
    p_player_id: playerId,
    p_category: category as Enums<"menu_category">,
    p_description: description,
    p_tag_ids: form.getAll("tags").map(String),
    ...(issueId && { p_issue_id: issueId }),
  });
  if (error) return { error: SAVE_FAILED };
  revalidatePath(`/coach/players/${playerId}`);
  return { savedAt: Date.now() };
}

export async function deleteIssue(playerId: string, issueId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("player_issues")
    .delete()
    .eq("id", issueId)
    .eq("player_id", playerId)
    .select("id");
  revalidatePath(`/coach/players/${playerId}`);
  return !error && data.length > 0;
}

export type InviteTarget =
  | { kind: "coach" }
  | { kind: "guardian"; playerId: string }
  | { kind: "password_reset"; userId: string };

/** 発行してよいかはDBの create_invitation が判定する */
export async function createInvitation(
  target: InviteTarget,
): Promise<{ path: string; expiresAt: string } | { error: string }> {
  const token = newInvitationToken();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_invitation", {
    p_token_hash: hashToken(token),
    p_kind: target.kind,
    ...(target.kind === "guardian" && { p_player_id: target.playerId }),
    ...(target.kind === "password_reset" && { p_target_user_id: target.userId }),
  });
  if (error) {
    return {
      error:
        error.code === "42501"
          ? "この人のリンクは発行できません。管理者に依頼してください。"
          : "リンクを発行できませんでした。もう一度お試しください。",
    };
  }
  return { path: `/invite/${token}`, expiresAt: data };
}
