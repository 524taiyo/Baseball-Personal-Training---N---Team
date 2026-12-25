import { FamilyHome } from "@/components/family/family-home";
import { findPlayer, players } from "@/data/players";

export default async function FamilyPage({
  searchParams,
}: {
  searchParams: Promise<{ player?: string | string[] }>;
}) {
  const { player: requested } = await searchParams;
  const player = (typeof requested === "string" && findPlayer(requested)) || players[0]!;
  return <FamilyHome player={player} />;
}
