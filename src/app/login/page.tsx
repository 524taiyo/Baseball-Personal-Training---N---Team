import { redirect } from "next/navigation";
import { LoginForm } from "@/components/account/forms";
import { Board } from "@/components/board";
import { Notice } from "@/components/ui";
import { safeNextPath } from "@/lib/account-form";
import { getViewer } from "@/lib/viewer";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, reset } = await searchParams;
  const path = safeNextPath(next);
  if (await getViewer()) redirect(path);
  return (
    <div className="mx-auto max-w-md space-y-6">
      <Board title="ログイン" />
      {reset === "1" && (
        <Notice>パスワードを変更しました。新しいパスワードでログインしてください。</Notice>
      )}
      <LoginForm next={path} />
      <p className="text-slate-700">
        はじめての方は、届いた招待リンクから登録してください。パスワードを忘れた方は、担当コーチに再設定リンクを依頼してください。
      </p>
    </div>
  );
}
