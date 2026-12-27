"use client";

import { useState } from "react";
import { addCoach, removeCoach } from "@/actions/players";
import { ConfirmButton } from "@/components/confirm-button";
import { inputClass } from "@/components/ui";

type Coach = { id: string; display_name: string };

/** 担当コーチの追加と解除。担当が0人になる解除はできない */
export function CoachEditor({
  playerId,
  playerName,
  coaches,
  others,
}: {
  playerId: string;
  playerName: string;
  coaches: Coach[];
  others: Coach[];
}) {
  const [selectedId, setSelectedId] = useState("");
  // 追加や解除で候補が変わったら、先頭の人に戻す
  const selected = others.find(({ id }) => id === selectedId) ?? others[0];
  return (
    <div className="card space-y-4">
      <ul className="space-y-3">
        {coaches.map(({ id, display_name }) => (
          <li key={id} className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold">{display_name}</span>
            {coaches.length > 1 && (
              <ConfirmButton
                label="担当から外す"
                title={`${display_name}さんを担当から外しますか？`}
                body={`${playerName}さんの情報を見られなくなります。配信中のメニューは残り、ほかの担当コーチが取り消せます。`}
                confirmLabel="担当から外す"
                keepLabel="やめる"
                onConfirm={() => removeCoach(playerId, id)}
              />
            )}
          </li>
        ))}
      </ul>
      {coaches.length === 1 && (
        <p className="text-sm text-slate-700">
          担当は1人以上必要です。交代するときは、先に新しい担当を追加してください。
        </p>
      )}
      {selected ? (
        <div className="space-y-3 border-t border-slate-200 pt-4">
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
          <ConfirmButton
            label="担当に追加する"
            title={`${selected.display_name}さんを担当に追加しますか？`}
            body={`${playerName}さんのプロフィール・動画・写真などを、すべて見られるようになります。`}
            confirmLabel="追加する"
            keepLabel="やめる"
            onConfirm={() => addCoach(playerId, selected.id)}
          />
        </div>
      ) : (
        <p className="text-sm text-slate-700">追加できるコーチは、ほかにいません。</p>
      )}
    </div>
  );
}
