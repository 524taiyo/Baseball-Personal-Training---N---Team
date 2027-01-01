import { DeleteRecordButton, RecordForm } from "@/components/growth/record-form";
import { formatDate } from "@/lib/assignments";
import { changeFromFirst, toBars, type MeasureField, type Measurement } from "@/lib/measurements";
import { listMeasurements } from "@/lib/queries";

const shortDate = (date: string) => `${Number(date.slice(5, 7))}/${Number(date.slice(8))}`;

function BarChart({
  records,
  field,
  label,
  unit,
  target,
}: {
  records: Measurement[];
  field: MeasureField;
  label: string;
  unit: string;
  target?: number | null;
}) {
  const { bars, targetHeight } = toBars(records, field, target);
  const change = changeFromFirst(records, field);
  return (
    <div>
      <h3 className="flex flex-wrap items-baseline justify-between gap-x-3 font-bold">
        <span>
          {label}
          <span className="ml-1 text-sm font-normal text-slate-600">（{unit}）</span>
        </span>
        {change && (
          <span className="text-sm text-slate-700">
            最初の記録から {change} {unit}
          </span>
        )}
      </h3>
      <div className="relative mt-3">
        {targetHeight !== null && (
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-28">
            <div
              className="absolute inset-x-0 border-t-2 border-dashed border-slate-500"
              style={{ bottom: `${targetHeight}%` }}
            />
          </div>
        )}
        <ol aria-label={`${label}の記録`} className="relative grid grid-cols-6">
          {bars.map(({ date, value, height }) => (
            <li key={date} className="flex flex-col items-center">
              <span className="sr-only">{formatDate(date)}：</span>
              <span className="flex h-28 w-full items-end justify-center border-b border-slate-400">
                <span
                  className="digits w-9 rounded-t bg-brand pt-1 text-center text-base text-white"
                  style={{ height: `${height}%` }}
                >
                  {value}
                </span>
              </span>
              <span aria-hidden="true" className="mt-1 text-sm text-slate-600 tabular-nums">
                {shortDate(date)}
              </span>
            </li>
          ))}
        </ol>
      </div>
      {target && (
        <p className="mt-1 flex items-center gap-2 text-sm text-slate-700">
          <span aria-hidden="true" className="w-5 border-t-2 border-dashed border-slate-500" />
          目標 {target} {unit}
        </p>
      )}
    </div>
  );
}

/** 球速と体重の移り変わり。保護者・選手とコーチの、選手の最初の画面に出す */
export async function Growth({
  player,
}: {
  player: { id: string; target_speed_kmh: number | null; ended_at: string | null };
}) {
  const records = await listMeasurements(player.id);
  const latest = records.at(-1);
  // プロフィールを入れるまでは、何も出さない
  if (!latest || player.target_speed_kmh === null) return null;
  return (
    <section aria-label="球速と体重の記録" className="space-y-3">
      <h2 className="text-lg font-bold">球速と体重の記録</h2>
      <div className="card space-y-6">
        <BarChart
          records={records}
          field="current_speed_kmh"
          label="球速"
          unit="km/h"
          target={player.target_speed_kmh}
        />
        <BarChart records={records} field="weight_kg" label="体重" unit="kg" />
        <div className="border-t border-slate-200 pt-2">
          {!player.ended_at && <RecordForm playerId={player.id} latest={latest} />}
          <details>
            <summary className="flex min-h-11 cursor-pointer items-center font-bold text-brand">
              すべての記録を見る（{records.length}件）
            </summary>
            <table className="mt-2 w-full text-left">
              <thead className="text-sm text-slate-600">
                <tr>
                  <th className="py-1 font-normal">日付</th>
                  <th className="py-1 font-normal">球速</th>
                  <th className="py-1 font-normal">体重</th>
                  {!player.ended_at && (
                    <th>
                      <span className="sr-only">操作</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 border-t border-slate-200">
                {records.toReversed().map(({ measured_on, current_speed_kmh, weight_kg }) => (
                  <tr key={measured_on}>
                    <td className="py-2 pr-2">
                      <span className="block text-sm text-slate-600">
                        {measured_on.slice(0, 4)}年
                      </span>
                      {formatDate(measured_on)}
                    </td>
                    <td className="pr-2 tabular-nums">{current_speed_kmh}</td>
                    <td className="pr-2 tabular-nums">{weight_kg}</td>
                    {!player.ended_at && (
                      <td className="text-right">
                        <DeleteRecordButton
                          playerId={player.id}
                          date={measured_on}
                          label={formatDate(measured_on)}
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
