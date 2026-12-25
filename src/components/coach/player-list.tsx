"use client";

import Link from "next/link";
import { StoreGate } from "@/components/store-gate";
import { players } from "@/data/players";
import { currentAssignments, formatDate } from "@/lib/assignments";

export function PlayerList() {
  return (
    <StoreGate>
      {(assignments, today) => (
        <ul className="space-y-4">
          {players.map((player) => {
            const { active, upcoming } = currentAssignments(assignments, player.id, today);
            const next = upcoming[0];
            return (
              <li key={player.id}>
                <Link href={`/coach/players/${player.id}`} className="card block hover:border-brand">
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-lg font-bold">{player.name}</span>
                    <span
                      className={`rounded-md px-2 py-1 text-sm font-bold ${
                        active ? "bg-brand-soft text-brand-dark" : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {active
                        ? `配信中（${formatDate(active.endDate)}まで）`
                        : next
                          ? `配信予定（${formatDate(next.startDate)}から）`
                          : "配信なし"}
                    </span>
                  </span>
                  <span className="mt-1 block text-sm text-slate-600">
                    {player.grade}・{player.positions.join("、")}
                  </span>
                  <span className="mt-2 block text-slate-700">課題：{player.issues.join("、")}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </StoreGate>
  );
}
