"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  acceptWithCurrentAccount,
  login,
  logout,
  register,
  resetPassword,
} from "@/actions/account";
import { useFormAction } from "@/components/use-form-action";
import { FieldError } from "@/components/ui";
import { NewPasswordField, TextField } from "./fields";

export function LoginForm({ next }: { next: string }) {
  const { state, pending, onSubmit } = useFormAction(login, {});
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
      <FieldError id="form-error" message={state.message} />
      <button type="submit" className="btn-primary w-full" disabled={pending}>
        {pending ? "ログイン中…" : "ログインする"}
      </button>
    </form>
  );
}

export function RegisterForm({ token }: { token: string }) {
  const { state, pending, onSubmit } = useFormAction(register.bind(null, token), {});
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <TextField
        name="name"
        label="お名前"
        autoComplete="name"
        error={state.errors?.name}
      />
      <TextField
        name="email"
        label="メールアドレス"
        type="email"
        autoComplete="username"
        error={state.errors?.email}
      />
      <NewPasswordField error={state.errors?.password} />
      <FieldError id="form-error" message={state.message} />
      <button type="submit" className="btn-primary w-full" disabled={pending}>
        {pending ? "登録中…" : "アカウントを作成する"}
      </button>
      <p>
        すでにアカウントがある方は、
        <Link
          href={`/login?next=${encodeURIComponent(`/invite/${token}`)}`}
          className="font-bold text-brand underline"
        >
          ログインして受け取る
        </Link>
      </p>
    </form>
  );
}

export function AcceptForm({ token, viewerName }: { token: string; viewerName: string }) {
  const [message, setMessage] = useState<string>();
  const [pending, startTransition] = useTransition();
  return (
    <div className="space-y-4">
      <p>
        <strong>{viewerName}</strong>さんとしてログイン中です。このアカウントで招待を受け取りますか？
      </p>
      <FieldError id="form-error" message={message} />
      <button
        type="button"
        className="btn-primary w-full"
        disabled={pending}
        onClick={() =>
          startTransition(async () => setMessage((await acceptWithCurrentAccount(token)).message))
        }
      >
        {pending ? "処理中…" : "招待を受け取る"}
      </button>
      <form action={logout}>
        <button type="submit" className="btn-secondary w-full">
          別の人なのでログアウトする
        </button>
      </form>
    </div>
  );
}

export function ResetForm({ token }: { token: string }) {
  const { state, pending, onSubmit } = useFormAction(resetPassword.bind(null, token), {});
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <NewPasswordField error={state.errors?.password} />
      <FieldError id="form-error" message={state.message} />
      <button type="submit" className="btn-primary w-full" disabled={pending}>
        {pending ? "保存中…" : "パスワードを変更する"}
      </button>
    </form>
  );
}
