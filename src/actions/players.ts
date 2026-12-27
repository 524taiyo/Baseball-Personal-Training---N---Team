"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { PLAYER_CONSENT_VERSION } from "@/lib/consent";
import type { Enums } from "@/lib/database.types";
import { hashToken, newInvitationToken } from "@/lib/invitations";
import { AREAS_REQUIRED, parseAreas, type MenuArea } from "@/lib/menu-areas";
import { categoryLabels, parseName, parsePlayer, type PlayerErrors } from "@/lib/player-form";
import { removeAllFiles } from "@/lib/player-files";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type PlayerState = { errors?: PlayerErrors & { areas?: string }; message?: string };

const SAVE_FAILED = "保存できませんでした。時間をおいて、もう一度お試しください。";

export async function createPlayer(
  returnTo: "coach" | "admin",
  _: PlayerState,
  form: FormData,
): Promise<PlayerState> {
  const { name, error: invalid } = parseName(form);
  const areas = parseAreas(form);
  const areasError = returnTo === "admin" && !areas ? AREAS_REQUIRED : undefined;
  if (invalid || areasError) return { errors: { name: invalid, areas: areasError } };
  const supabase = await createClient();
  const { data: playerId, error } = await supabase.rpc("create_player", {
    p_name: name,
    // コーチ本人の登録では、担当は本人、分野は全部になる
    ...(returnTo === "admin" && {
      p_coach_id: String(form.get("coach_id") ?? ""),
      p_areas: areas!,
    }),
  });
  if (error) return { message: SAVE_FAILED };
  redirect(`/${returnTo}/players/${playerId}`);
}

export async function renamePlayer(
  playerId: string,
  _: PlayerState,
  form: FormData,
): Promise<PlayerState> {
  const { name, error: invalid } = parseName(form);
  if (invalid) return { errors: { name: invalid } };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("players")
    .update({ name })
    .eq("id", playerId)
    .select("id");
  if (error || data.length === 0) return { message: SAVE_FAILED };
  redirect(`/coach/players/${playerId}/info`);
}

/** 担当の追加と、分野の変更。変えられるのが管理者だけであることは、DBが判定する */
export async function setCoach(
  playerId: string,
  coachId: string,
  areas: MenuArea[],
): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_player_coach", {
    p_player_id: playerId,
    p_coach_id: coachId,
    p_areas: areas,
  });
  revalidatePath("/", "layout");
  return !error;
}

export async function removeCoach(playerId: string, coachId: string): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_player_coach", {
    p_player_id: playerId,
    p_coach_id: coachId,
  });
  revalidatePath("/", "layout");
  return !error;
}

export async function givePlayerConsent(playerId: string): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("give_player_consent", {
    p_player_id: playerId,
    p_version: PLAYER_CONSENT_VERSION,
  });
  revalidatePath("/family", "layout");
  return !error;
}

/**
 * 保護者から頼まれたときに、管理者がすべて消す。
 * 新しい登録を止めてからファイルを消し、残っていないことをDBが確かめて記録を消す。
 * 途中で失敗しても、もう一度押せば続きから消える。
 */
export async function deletePlayer(playerId: string): Promise<boolean> {
  const supabase = await createClient();
  // 管理者かどうかはDBが判定する。通らなければ、秘密キーでの削除に進まない
  const stopped = await supabase.rpc("stop_player", { p_player_id: playerId });
  if (stopped.error) return false;
  if (!(await removeAllFiles(createAdminClient(), playerId))) return false;
  const { error } = await supabase.rpc("delete_player", { p_player_id: playerId });
  revalidatePath("/", "layout");
  return !error;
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
    returnTo === "coach" ? `/coach/players/${playerId}/info` : `/family/profile?player=${playerId}`,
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
