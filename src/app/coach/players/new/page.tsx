import { createPlayer } from "@/actions/players";
import { BackLink } from "@/components/back-link";
import { NameForm } from "@/components/player/name-form";
import { requireRole } from "@/lib/viewer";

export default async function NewPlayerPage() {
  await requireRole("coach");
  return (
    <div className="space-y-6">
      <div>
        <BackLink href="/coach">担当選手</BackLink>
        <h1 className="text-2xl font-bold">選手の登録</h1>
      </div>
      <NameForm action={createPlayer.bind(null, "coach")} submitLabel="選手を登録する" cancelHref="/coach" />
    </div>
  );
}
