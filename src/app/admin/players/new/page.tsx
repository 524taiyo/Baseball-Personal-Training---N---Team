import { createPlayer } from "@/actions/players";
import { BackLink } from "@/components/back-link";
import { NameForm } from "@/components/player/name-form";
import { EmptyCard } from "@/components/ui";
import { listUsers } from "@/lib/queries";
import { requireRole } from "@/lib/viewer";

export default async function AdminNewPlayerPage() {
  await requireRole("admin");
  const coaches = (await listUsers()).filter(({ user_roles }) =>
    user_roles.some(({ role }) => role === "coach"),
  );
  return (
    <div className="space-y-6">
      <div>
        <BackLink href="/admin">利用者・選手</BackLink>
        <h1 className="text-2xl font-bold">選手の登録</h1>
      </div>
      {coaches.length === 0 ? (
        <EmptyCard title="コーチがまだいません">先にコーチを招待してください。</EmptyCard>
      ) : (
        <NameForm
          action={createPlayer.bind(null, "admin")}
          coaches={coaches}
          submitLabel="選手を登録する"
          cancelHref="/admin"
        />
      )}
    </div>
  );
}
