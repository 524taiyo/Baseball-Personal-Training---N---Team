import { createPlayer } from "@/actions/players";
import { Board } from "@/components/coach/board";
import { NameForm } from "@/components/player/name-form";
import { requireRole } from "@/lib/viewer";

export default async function NewPlayerPage() {
  await requireRole("coach");
  return (
    <div className="space-y-6">
      <Board title="選手の登録" back={{ href: "/coach", label: "担当選手" }} />
      <NameForm
        action={createPlayer.bind(null, "coach")}
        submitLabel="選手を登録する"
        cancelHref="/coach"
      />
    </div>
  );
}
