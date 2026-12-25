import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { AssignForm } from "@/components/coach/assign-form";
import { findPlayer } from "@/data/players";

export default async function AssignPage({ params }: { params: Promise<{ playerId: string }> }) {
  const player = findPlayer((await params).playerId);
  if (!player) notFound();

  return (
    <div className="space-y-6">
      <div>
        <BackLink href={`/coach/players/${player.id}`}>{player.name}</BackLink>
        <h1 className="text-2xl font-bold">練習メニューの作成</h1>
        <p className="mt-1 text-slate-700">課題：{player.issues.join("、")}</p>
      </div>
      <AssignForm player={player} />
    </div>
  );
}
