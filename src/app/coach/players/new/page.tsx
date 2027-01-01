import { createPlayer } from "@/actions/players";
import { Board } from "@/components/board";
import { NameForm } from "@/components/player/name-form";
import { getT } from "@/lib/i18n/server";
import { requireRole } from "@/lib/viewer";

export default async function NewPlayerPage() {
  const t = await getT();
  await requireRole("coach");
  return (
    <div className="space-y-6">
      <Board title={t("選手の登録")} back={{ href: "/coach", label: t("担当選手") }} />
      <NameForm
        action={createPlayer.bind(null, "coach")}
        submitLabel={t("選手を登録する")}
        cancelHref="/coach"
      />
    </div>
  );
}
