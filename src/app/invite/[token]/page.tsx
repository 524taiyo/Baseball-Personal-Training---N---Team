import { getT } from "@/lib/i18n/server";
import type { Metadata } from "next";
import { AcceptForm, RegisterForm, ResetForm } from "@/components/account/forms";
import { Board } from "@/components/board";
import { EmptyCard } from "@/components/ui";
import { findInvitationKind } from "@/lib/invitations";
import { getViewer } from "@/lib/viewer";

// リンクが検索結果や他のサイトに伝わらないようにする
export const metadata: Metadata = { robots: { index: false }, referrer: "no-referrer" };

const titles = {
  owner: "管理者・コーチとして登録",
  coach: "コーチとして登録",
  guardian: "保護者として登録",
  password_reset: "パスワードの変更",
};

export default async function InvitePage({ params }: PageProps<"/invite/[token]">) {
  const { token } = await params;
  const t = await getT();
  const kind = await findInvitationKind(token);
  if (!kind) {
    return (
      <EmptyCard title={t("このリンクは使えません")}>
        {t(
          "使用済みか、期限が切れています。送ってくれた人に、新しいリンクの発行を依頼してください。",
        )}
      </EmptyCard>
    );
  }
  const viewer = kind === "password_reset" ? null : await getViewer();
  return (
    <div className="mx-auto max-w-md space-y-6">
      <Board title={t(titles[kind])} />
      {kind === "password_reset" ? (
        <ResetForm token={token} />
      ) : viewer ? (
        <AcceptForm
          token={token}
          viewerName={viewer.name}
          staffWarning={kind === "guardian" && viewer.roles.some((role) => role !== "guardian")}
        />
      ) : (
        <RegisterForm token={token} />
      )}
    </div>
  );
}
