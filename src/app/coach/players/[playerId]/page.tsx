import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { PlayerAssignments } from "@/components/coach/player-assignments";
import { findPlayer } from "@/data/players";

export default async function PlayerPage({
  params,
  searchParams,
}: {
  params: Promise<{ playerId: string }>;
  searchParams: Promise<{ delivered?: string }>;
}) {
  const player = findPlayer((await params).playerId);
  if (!player) notFound();
  const { delivered } = await searchParams;

  return (
    <div className="space-y-6">
      <div>
        <BackLink href="/coach">担当選手</BackLink>
        <h1 className="text-2xl font-bold">{player.name}</h1>
        <p className="mt-1 text-slate-600">
          {player.grade}・{player.positions.join("、")}
        </p>
      </div>
      <section className="card">
        <h2 className="font-bold">課題</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {player.issues.map((issue) => (
            <li key={issue}>{issue}</li>
          ))}
        </ul>
      </section>
      <PlayerAssignments player={player} justDelivered={delivered === "1"} />
    </div>
  );
}
