import { getT } from "@/lib/i18n/server";
import { areaNames } from "@/lib/menu-areas";
import { batsLabels, categoryLabels, numberFields, throwsLabels } from "@/lib/player-form";
import type { PlayerDetail } from "@/lib/queries";

export async function PlayerProfile({ player }: { player: PlayerDetail }) {
  const t = await getT();
  const comma = t.lang === "en" ? ", " : "、";
  if (!player.positions) {
    return <p className="card text-slate-700">{t("まだ入力されていません。")}</p>;
  }
  const rows = [
    [t("ポジション"), player.positions.map((position) => t(position)).join(comma)],
    [
      t("投打"),
      [throwsLabels[player.throws!], batsLabels[player.bats!]]
        .map((label) => t(label))
        .join(t.lang === "en" ? " / " : "・"),
    ],
    ...numberFields.map(({ name, label, unit }) => [t(label), `${player[name]} ${unit}`]),
    [t("怪我・痛み"), player.injury_notes || t("なし")],
    [
      t("担当コーチ"),
      player.coaches
        .map(({ profile, areas }) =>
          t("{name}（{areas}）", { name: profile?.display_name ?? "", areas: areaNames(areas, t) }),
        )
        .join("\n") || t("なし"),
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

export async function IssueList({ issues }: { issues: PlayerDetail["issues"] }) {
  const t = await getT();
  if (issues.length === 0)
    return <p className="card text-slate-700">{t("登録された課題はありません。")}</p>;
  return (
    <ul className="card space-y-3">
      {issues.map((issue) => (
        <li key={issue.id}>
          <span className="block text-sm text-slate-600">{t(categoryLabels[issue.category])}</span>
          {issue.description}
        </li>
      ))}
    </ul>
  );
}
