import { areaNames } from "@/lib/menu-areas";
import { batsLabels, categoryLabels, numberFields, throwsLabels } from "@/lib/player-form";
import type { PlayerDetail } from "@/lib/queries";

export function PlayerProfile({ player }: { player: PlayerDetail }) {
  if (!player.positions) {
    return <p className="card text-slate-700">まだ入力されていません。</p>;
  }
  const rows = [
    ["ポジション", player.positions.join("、")],
    ["投打", `${throwsLabels[player.throws!]}・${batsLabels[player.bats!]}`],
    ...numberFields.map(({ name, label, unit }) => [label, `${player[name]} ${unit}`]),
    ["怪我・痛み", player.injury_notes || "なし"],
    [
      "担当コーチ",
      player.coaches
        .map(({ profile, areas }) => `${profile?.display_name}（${areaNames(areas)}）`)
        .join("\n") || "なし",
    ],
  ];
  return (
    <dl className="card grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
      {rows.map(([label, value]) => (
        <div key={label} className="col-span-2 grid grid-cols-subgrid">
          <dt className="text-slate-600">{label}</dt>
          <dd className="whitespace-pre-wrap font-bold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function IssueList({ issues }: { issues: PlayerDetail["issues"] }) {
  if (issues.length === 0)
    return <p className="card text-slate-700">登録された課題はありません。</p>;
  return (
    <ul className="card space-y-3">
      {issues.map((issue) => (
        <li key={issue.id}>
          <span className="block text-sm text-slate-600">{categoryLabels[issue.category]}</span>
          {issue.description}
        </li>
      ))}
    </ul>
  );
}
