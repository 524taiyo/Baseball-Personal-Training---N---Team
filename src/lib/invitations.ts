import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { Enums } from "@/lib/database.types";
import { createAdminClient } from "@/lib/supabase/admin";

export function newInvitationToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** 使用済み・期限切れ・存在しないリンクは、区別せず null を返す */
export async function findInvitationKind(token: string): Promise<Enums<"invitation_kind"> | null> {
  const { data, error } = await createAdminClient()
    .from("invitations")
    .select("kind")
    .eq("token_hash", hashToken(token))
    .is("used_at", null)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (error) throw error;
  return data?.kind ?? null;
}
