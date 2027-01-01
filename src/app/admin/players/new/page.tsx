import { createPlayer } from "@/actions/players";
import { Board } from "@/components/board";
import { NameForm } from "@/components/player/name-form";
import { EmptyCard } from "@/components/ui";
import { getT } from "@/lib/i18n/server";
import { listUsers } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function AdminNewPlayerPage() {
  const t = await getT();
  await requireRole("admin");
  const coaches = (await listUsers()).filter(({ user_roles }) =>
    user_roles.some(({ role }) => role === "coach"),
  );
  return (
    <div className="space-y-6">
      <Board title={t("選手の登録")} back={{ href: "/admin", label: t("利用者・選手") }} />
      {coaches.length === 0 ? (
        <EmptyCard title={t("コーチがまだいません")}>
          {t("先にコーチを招待してください。")}
        </EmptyCard>
      ) : (
        <NameForm
          action={createPlayer.bind(null, "admin")}
          coaches={coaches}
          submitLabel={t("選手を登録する")}
          cancelHref="/admin"
        />
      )}
    </div>
  );
}
