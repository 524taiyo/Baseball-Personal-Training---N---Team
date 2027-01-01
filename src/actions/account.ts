"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  safeNextPath,
  validateAccount,
  validatePassword,
  type AccountErrors,
} from "@/lib/account-form";
import { saveLang } from "@/lib/i18n/server";
import { findInvitationKind, hashToken } from "@/lib/invitations";
import { removeDevice } from "@/lib/push";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";

export type AccountState = { errors?: AccountErrors; message?: string };

const INVALID_LINK = "このリンクは使えません。送ってくれた人に、新しいリンクを依頼してください。";
const RETRY = "処理できませんでした。時間をおいて、もう一度お試しください。";

/** 招待された役割の画面を開く。役割が増えるので、見出しの切り替えボタンも更新する */
function openInvitedSide(kind: string): never {
  revalidatePath("/", "layout");
  redirect(kind === "guardian" ? "/family" : "/coach");
}

export async function login(_: AccountState, form: FormData): Promise<AccountState> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: String(form.get("email") ?? "").trim(),
    password: String(form.get("password") ?? ""),
  });
  if (error) {
    return {
      message:
        error.status === 429
          ? "ログインの回数が多すぎます。数分待ってから、もう一度お試しください。"
          : error.status && error.status < 500
            ? "メールアドレスまたはパスワードが一致しません。"
            : RETRY,
    };
  }
  // 同じ端末で別の人がログインしたら、前の人の通知を止める
  await removeDevice(data.user.id);
  await saveLang(supabase);
  redirect(safeNextPath(form.get("next")));
}

export async function logout() {
  const supabase = await createClient();
  await removeDevice();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}

export async function register(
  token: string,
  _: AccountState,
  form: FormData,
): Promise<AccountState> {
  const input = {
    name: String(form.get("name") ?? "").trim(),
    email: String(form.get("email") ?? "").trim(),
    password: String(form.get("password") ?? ""),
  };
  const errors = validateAccount(input);
  if (Object.keys(errors).length > 0) return { errors };

  const kind = await findInvitationKind(token);
  if (!kind || kind === "password_reset") return { message: INVALID_LINK };

  const admin = createAdminClient();
  const created = await admin.auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: true,
  });
  if (created.error) {
    if (created.error.code === "email_exists") {
      return {
        errors: { email: "登録済みのメールアドレスです。下の「ログインして受け取る」へ進んでください。" },
      };
    }
    return { message: RETRY };
  }

  const accepted = await admin.rpc("accept_invitation", {
    p_token_hash: hashToken(token),
    p_user_id: created.data.user.id,
    p_display_name: input.name,
  });
  if (accepted.error) {
    // 同時に使われた場合など。権限のないアカウントを残さない
    await admin.auth.admin.deleteUser(created.data.user.id);
    return { message: accepted.error.code === "P0002" ? INVALID_LINK : RETRY };
  }

  const supabase = await createClient();
  await supabase.auth.signInWithPassword({ email: input.email, password: input.password });
  await removeDevice(created.data.user.id);
  await saveLang(supabase);
  openInvitedSide(kind);
}

export async function acceptWithCurrentAccount(token: string): Promise<AccountState> {
  const viewer = await getViewer();
  if (!viewer) redirect(`/login?next=${encodeURIComponent(`/invite/${token}`)}`);
  const { data: kind, error } = await createAdminClient().rpc("accept_invitation", {
    p_token_hash: hashToken(token),
    p_user_id: viewer.id,
  });
  if (error) return { message: error.code === "P0002" ? INVALID_LINK : RETRY };
  await saveLang(await createClient());
  openInvitedSide(kind);
}

export async function resetPassword(
  token: string,
  _: AccountState,
  form: FormData,
): Promise<AccountState> {
  const password = String(form.get("password") ?? "");
  const invalid = validatePassword(password);
  if (invalid) return { errors: { password: invalid } };

  const admin = createAdminClient();
  const { data: userId, error } = await admin.rpc("consume_password_reset", {
    p_token_hash: hashToken(token),
  });
  if (error) return { message: RETRY };
  if (!userId) return { message: INVALID_LINK };
  const updated = await admin.auth.admin.updateUserById(userId, { password });
  if (updated.error) {
    return { message: "変更できませんでした。新しいリンクを依頼して、もう一度お試しください。" };
  }
  redirect("/login?reset=1");
}
