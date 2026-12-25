import { PlayerList } from "@/components/coach/player-list";

export default function CoachPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">担当選手</h1>
      <PlayerList />
    </div>
  );
}
