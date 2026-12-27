"use client";

import { useState } from "react";
import { removeCoach, setCoach } from "@/actions/players";
import { optionClass } from "@/components/choices";
import { ConfirmButton } from "@/components/confirm-button";
import { inputClass } from "@/components/ui";
import { AREAS, areaLabels, areaNames, type MenuArea } from "@/lib/menu-areas";

type Coach = { id: string; display_name: string };

/** 担当コーチの追加・解除と、分野の変更。担当が0人になる解除はできない */
export function CoachEditor({
  playerId,
  playerName,
  coaches,
  others,
}: {
  playerId: string;
  playerName: string;
  coaches: (Coach & { areas: MenuArea[] })[];
  others: Coach[];
}) {
  const [selectedId, setSelectedId] = useState("");
  const [newAreas, setNewAreas] = useState<MenuArea[]>([]);
  // 追加や解除で候補が変わったら、先頭の人に戻す
  const selected = others.find(({ id }) => id === selectedId) ?? others[0];
  return (
    <div className="card space-y-4">
      <ul className="space-y-4">
        {coaches.map((coach) => (
          <li key={coach.id} className="space-y-2 border-b border-slate-200 pb-4">
            <p>
              <span className="block font-bold">{coach.display_name}</span>
              <span className="block text-sm text-slate-700">分野：{areaNames(coach.areas)}</span>
            </p>
            <div className="space-y-3">
              {/* 保存すると key が変わり、閉じた状態に戻る */}
              <AreaChange key={coach.areas.join()} playerId={playerId} coach={coach} />
              {coaches.length > 1 && (
                <ConfirmButton
                  label="担当から外す"
                  title={`${coach.display_name}さんを担当から外しますか？`}
                  body={`${playerName}さんの情報を見られなくなります。配信中のメニューは残り、ほかの担当コーチが取り消せます。`}
                  confirmLabel="担当から外す"
                  keepLabel="やめる"
                  onConfirm={() => removeCoach(playerId, coach.id)}
                />
              )}
            </div>
          </li>
        ))}
      </ul>
      {coaches.length === 1 && (
        <p className="text-sm text-slate-700">
          担当は1人以上必要です。交代するときは、先に新しい担当を追加してください。
        </p>
      )}
      {selected ? (
        <div className="space-y-4">
          <div>
            <label htmlFor="new-coach" className="font-bold">
              追加するコーチ
            </label>
            <select
              id="new-coach"
              value={selected.id}
              onChange={(event) => setSelectedId(event.target.value)}
              className={inputClass}
            >
              {others.map(({ id, display_name }) => (
                <option key={id} value={id}>
                  {display_name}
                </option>
              ))}
            </select>
          </div>
          <AreaChoices legend="担当する分野" areas={newAreas} onChange={setNewAreas} />
          {newAreas.length > 0 && (
            <ConfirmButton
              label="担当に追加する"
              title={`${selected.display_name}さんを担当に追加しますか？`}
              body={`配信できるのは「${areaNames(newAreas)}」のメニューです。${playerName}さんのプロフィール・動画・写真などは、すべて見られるようになります。`}
              confirmLabel="追加する"
              keepLabel="やめる"
              onConfirm={async () => {
                const added = await setCoach(playerId, selected.id, newAreas);
                if (added) setNewAreas([]);
                return added;
              }}
            />
          )}
        </div>
      ) : (
        <p className="text-sm text-slate-700">追加できるコーチは、ほかにいません。</p>
      )}
    </div>
  );
}

function AreaChange({
  playerId,
  coach,
}: {
  playerId: string;
  coach: Coach & { areas: MenuArea[] };
}) {
  const [areas, setAreas] = useState(coach.areas);
  return (
    <details>
      <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold text-brand">
        分野を変える
      </summary>
      <div className="space-y-4 py-2">
        <AreaChoices legend={`${coach.display_name}さんの分野`} areas={areas} onChange={setAreas} />
        {areas.length > 0 && areaNames(areas) !== areaNames(coach.areas) && (
          <ConfirmButton
            label="分野を保存する"
            title={`${coach.display_name}さんの分野を変えますか？`}
            body={`これから配信できるのは「${areaNames(areas)}」のメニューです。配信済みのメニューは、そのまま残ります。`}
            confirmLabel="変える"
            keepLabel="やめる"
            onConfirm={() => setCoach(playerId, coach.id, areas)}
          />
        )}
      </div>
    </details>
  );
}

function AreaChoices({
  legend,
  areas,
  onChange,
}: {
  legend: string;
  areas: MenuArea[];
  onChange: (areas: MenuArea[]) => void;
}) {
  return (
    <fieldset>
      <legend className="font-bold">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {AREAS.map((area) => (
          <label key={area} className={optionClass}>
            <input
              type="checkbox"
              checked={areas.includes(area)}
              // いつも同じ順に並べる
              onChange={() =>
                onChange(AREAS.filter((one) => areas.includes(one) !== (one === area)))
              }
              className="size-5 accent-brand"
            />
            {areaLabels[area]}
          </label>
        ))}
      </div>
      {areas.length === 0 && (
        <p className="mt-2 text-sm text-slate-700">1つ以上選ぶと、保存できます。</p>
      )}
    </fieldset>
  );
}
