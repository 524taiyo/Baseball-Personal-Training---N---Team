import { getT } from "@/lib/i18n/server";
import { Fragment } from "react";
import { DeleteRecordButton, RecordForm } from "@/components/growth/record-form";
import { formatDate } from "@/lib/assignments";
import { changeFromFirst, toLines, type Measurement } from "@/lib/measurements";
import { listMeasurements } from "@/lib/queries";

const shortDate = (date: string) => `${Number(date.slice(5, 7))}/${Number(date.slice(8))}`;

async function LineChart({ records, target }: { records: Measurement[]; target: number }) {
  const t = await getT();
  const { points, targetY } = toLines(records, target);
  const speedChange = changeFromFirst(records, "current_speed_kmh");
  const weightChange = changeFromFirst(records, "weight_kg");
  const line = (key: "speedY" | "weightY") =>
    points.map((point) => `${point.x},${100 - point[key]}`).join(" ");
  return (
    <div>
      <ul className="space-y-1 text-sm text-slate-700">
        <li className="flex flex-wrap items-center gap-x-2">
          <span aria-hidden="true" className="size-3 rounded-full bg-speed" />
          <span className="font-bold text-slate-900">{t("球速（km/h）")}</span>
          {speedChange && <span>{t("最初の記録から {change} km/h", { change: speedChange })}</span>}
        </li>
        <li className="flex flex-wrap items-center gap-x-2">
          <span aria-hidden="true" className="size-3 bg-weight" />
          <span className="font-bold text-slate-900">{t("体重（kg）")}</span>
          {weightChange && <span>{t("最初の記録から {change} kg", { change: weightChange })}</span>}
        </li>
        <li className="flex items-center gap-x-2">
          <span aria-hidden="true" className="w-5 border-t-2 border-dashed border-slate-500" />
          {t("球速の目標 {target} km/h", { target })}
        </li>
      </ul>
      <ol className="sr-only" aria-label={t("グラフの記録")}>
        {points.map(({ measured_on, current_speed_kmh, weight_kg }) => (
          <li key={measured_on}>
            {t("{date}：球速 {speed} km/h、体重 {weight} kg", {
              date: formatDate(measured_on, t.lang),
              speed: current_speed_kmh,
              weight: weight_kg,
            })}
          </li>
        ))}
      </ol>
      {/* 上下の余白は、点に付ける数字の分 */}
      <div aria-hidden="true" className="mt-2 pt-8">
        <div className="relative h-48">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible fill-none"
            strokeWidth="2"
            strokeLinejoin="round"
          >
            {targetY !== null && (
              <path
                d={`M0 ${100 - targetY}H100`}
                className="stroke-slate-500"
                strokeDasharray="6 4"
                vectorEffect="non-scaling-stroke"
              />
            )}
            <polyline
              points={line("speedY")}
              className="stroke-speed"
              vectorEffect="non-scaling-stroke"
            />
            <polyline
              points={line("weightY")}
              className="stroke-weight"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {points.map(({ measured_on, x, speedY, weightY, current_speed_kmh, weight_kg }) => (
            <Fragment key={measured_on}>
              <span
                className="absolute size-3 -translate-x-1/2 translate-y-1/2 rounded-full bg-speed ring-2 ring-white"
                style={{ left: `${x}%`, bottom: `${speedY}%` }}
              />
              <span
                className="digits absolute mb-2 -translate-x-1/2 rounded-sm bg-white px-0.5 text-base leading-tight"
                style={{ left: `${x}%`, bottom: `${speedY}%` }}
              >
                {current_speed_kmh}
              </span>
              <span
                className="absolute size-3 -translate-x-1/2 translate-y-1/2 bg-weight ring-2 ring-white"
                style={{ left: `${x}%`, bottom: `${weightY}%` }}
              />
              <span
                className="digits absolute mt-2 -translate-x-1/2 rounded-sm bg-white px-0.5 text-base leading-tight"
                style={{ left: `${x}%`, top: `${100 - weightY}%` }}
              >
                {weight_kg}
              </span>
            </Fragment>
          ))}
        </div>
        <div className="mt-8 flex border-t border-slate-400 pt-1">
          {points.map(({ measured_on }) => (
            <span
              key={measured_on}
              className="flex-1 text-center text-sm text-slate-600 tabular-nums"
            >
              {shortDate(measured_on)}
            </span>
          ))}
        </div>
      </div>
      <p className="mt-2 text-sm text-slate-700">
        {points.length > 1
          ? t(
              "2本の線が同じ向きに動くほど、球速と体重が一緒に変わっています。傾きは、変化の割合です。",
            )
          : t("別の日にもう一度記録すると、線でつながります。")}
      </p>
    </div>
  );
}

/** 球速と体重の移り変わり。保護者・選手とコーチの、選手の最初の画面に出す */
export async function Growth({
  player,
}: {
  player: { id: string; target_speed_kmh: number | null; ended_at: string | null };
}) {
  const t = await getT();
  const records = await listMeasurements(player.id);
  const latest = records.at(-1);
  // プロフィールを入れるまでは、何も出さない
  if (!latest || player.target_speed_kmh === null) return null;
  return (
    <section aria-label={t("球速と体重の記録")} className="space-y-3">
      <h2 className="text-lg font-bold">{t("球速と体重の記録")}</h2>
      <div className="card space-y-6">
        <LineChart records={records} target={player.target_speed_kmh} />
        <div className="border-t border-slate-200 pt-2">
          {!player.ended_at && <RecordForm playerId={player.id} latest={latest} />}
          <details>
            <summary className="flex min-h-11 cursor-pointer items-center font-bold text-brand">
              {t("すべての記録を見る（{count}件）", { count: records.length })}
            </summary>
            <table className="mt-2 w-full text-left">
              <thead className="text-sm text-slate-600">
                <tr>
                  <th className="py-1 font-normal">{t("日付")}</th>
                  <th className="py-1 font-normal">{t("球速")}</th>
                  <th className="py-1 font-normal">{t("体重")}</th>
                  {!player.ended_at && (
                    <th>
                      <span className="sr-only">{t("操作")}</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 border-t border-slate-200">
                {records.toReversed().map(({ measured_on, current_speed_kmh, weight_kg }) => (
                  <tr key={measured_on}>
                    <td className="py-2 pr-2">
                      <span className="block text-sm text-slate-600">
                        {t("{year}年", { year: measured_on.slice(0, 4) })}
                      </span>
                      {formatDate(measured_on, t.lang)}
                    </td>
                    <td className="pr-2 tabular-nums">{current_speed_kmh}</td>
                    <td className="pr-2 tabular-nums">{weight_kg}</td>
                    {!player.ended_at && (
                      <td className="text-right">
                        <DeleteRecordButton
                          playerId={player.id}
                          date={measured_on}
                          label={formatDate(measured_on, t.lang)}
                        />
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </div>
      </div>
    </section>
  );
}
