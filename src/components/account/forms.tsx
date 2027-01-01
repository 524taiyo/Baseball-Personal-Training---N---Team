"use client";

import { useT } from "@/components/lang-provider";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import {
  acceptWithCurrentAccount,
  login,
  logout,
  register,
  resetPassword,
} from "@/actions/account";
import { CONNECTION_FAILED, useFormAction } from "@/components/use-form-action";
import { FieldError } from "@/components/ui";
import { NewPasswordField, TextField } from "./fields";

export function LoginForm({ next }: { next: string }) {
  const { state, pending, onSubmit, failed } = useFormAction(login, {});
  const t = useT();
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <input type="hidden" name="next" value={next} />
      <TextField name="email" label="メールアドレス" type="email" autoComplete="username" />
      <TextField
        name="password"
        label="パスワード"
        type="password"
        autoComplete="current-password"
      />
      <FieldError id="form-error" message={failed ?? state.message} />
      <button type="submit" className="btn-primary w-full" disabled={pending}>
        {t(pending ? "ログイン中…" : "ログインする")}
      </button>
    </form>
  );
}

export function RegisterForm({ token }: { token: string }) {
  const { state, pending, onSubmit, failed } = useFormAction(register.bind(null, token), {});
  const t = useT();
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <TextField name="name" label="お名前" autoComplete="name" error={state.errors?.name} />
      <TextField
        name="email"
        label="メールアドレス"
        type="email"
        autoComplete="username"
        error={state.errors?.email}
      />
      <NewPasswordField error={state.errors?.password} />
      <FieldError id="form-error" message={failed ?? state.message} />
      <button type="submit" className="btn-primary w-full" disabled={pending}>
        {t(pending ? "登録中…" : "アカウントを作成する")}
      </button>
      <p>
        {t("すでにアカウントがある方は、")}
        <Link
          href={`/login?next=${encodeURIComponent(`/invite/${token}`)}`}
          className="font-bold text-brand underline"
        >
          {t("ログインして受け取る")}
        </Link>
      </p>
    </form>
  );
}

export function AcceptForm({
  token,
  viewerName,
  staffWarning,
}: {
  token: string;
  viewerName: string;
  staffWarning: boolean;
}) {
  const t = useT();
  const [message, setMessage] = useState<string>();
  const [pending, startTransition] = useTransition();
  return (
    <div className="space-y-4">
      <p>
        {t("{name}さんとしてログイン中です。このアカウントで招待を受け取りますか？", {
          name: viewerName,
        })}
      </p>
      {staffWarning && (
        <div className="card space-y-2">
          <p className="font-bold">{t("これは保護者用のリンクです")}</p>
          <p>
            {t(
              "ログイン中のアカウントは、コーチまたは管理者です。保護者に送るリンクなら、ここでは受け取らず、そのまま保護者へ送ってください。受け取るとリンクは使用済みになります。",
            )}
          </p>
          <p>{t("自分の子どもの場合は、このまま受け取れます。")}</p>
        </div>
      )}
      <FieldError id="form-error" message={message} />
      <button
        type="button"
        className="btn-primary w-full"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            try {
              setMessage((await acceptWithCurrentAccount(token)).message);
            } catch (error) {
              unstable_rethrow(error);
              setMessage(CONNECTION_FAILED);
            }
          })
        }
      >
        {t(pending ? "処理中…" : "招待を受け取る")}
      </button>
      <form action={logout}>
        <button type="submit" className="btn-secondary w-full">
          {t("別の人なのでログアウトする")}
        </button>
      </form>
    </div>
  );
}

export function ResetForm({ token }: { token: string }) {
  const { state, pending, onSubmit, failed } = useFormAction(resetPassword.bind(null, token), {});
  const t = useT();
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <NewPasswordField error={state.errors?.password} />
      <FieldError id="form-error" message={failed ?? state.message} />
      <button type="submit" className="btn-primary w-full" disabled={pending}>
        {t(pending ? "保存中…" : "パスワードを変更する")}
      </button>
    </form>
  );
}
