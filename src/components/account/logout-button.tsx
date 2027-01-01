"use client";

import { logout } from "@/actions/account";
import { ConfirmButton } from "@/components/confirm-button";

/** 押しまちがいで通知が止まらないよう、確かめてからログアウトする */
export function LogoutButton({ className }: { className: string }) {
  return (
    <ConfirmButton
      label="ログアウト"
      title="ログアウトしますか？"
      body="この端末には、アプリの通知が届かなくなります。もう一度使うには、メールアドレスとパスワードが必要です。"
      confirmLabel="ログアウトする"
      pendingLabel="ログアウト中…"
      keepLabel="このまま使う"
      onConfirm={async () => {
        await logout();
        return true;
      }}
      className={className}
    />
  );
}
