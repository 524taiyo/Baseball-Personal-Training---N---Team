"use client";

import Link from "next/link";
import { StoreGate } from "@/components/store-gate";
import { categoryLabels, findMenu } from "@/data/menus";
import { players } from "@/data/players";
import { currentAssignments, formatDate, formatPeriod } from "@/lib/assignments";
import type { Player } from "@/lib/types";

export function FamilyHome({ player }: { player: Player }) {
  return (
    <div className="space-y-6">
      <nav aria-label="選手の切り替え">
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {players.map(({ id, name }) => (
            <li key={id}>
              <Link
                href={`/family?player=${id}`}
                aria-current={id === player.id ? "true" : undefined}
                className={`flex min-h-11 items-center justify-center rounded-lg border px-2 text-sm font-bold ${
                  id === player.id
                    ? "border-brand bg-brand text-white"
                    : "border-slate-300 bg-white hover:bg-slate-100"
                }`}
              >
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <h1 className="text-2xl font-bold">{player.name}さんの練習</h1>
      <StoreGate>
        {(assignments, today) => {
          const { active, upcoming } = currentAssignments(assignments, player.id, today);
          return (
            <>
              {active ? (
                <>
                  <section className="card space-y-3">
                    <div>
                      <h2 className="text-sm font-bold text-slate-600">練習する期間</h2>
                      <p className="font-bold">{formatPeriod(active)}</p>
                    </div>
                    {active.comment && (
                      <div>
                        <h2 className="text-sm font-bold text-slate-600">コーチから</h2>
                        <p className="whitespace-pre-wrap">{active.comment}</p>
                      </div>
                    )}
                  </section>
                  <section className="space-y-3">
                    <h2 className="text-lg font-bold">いまの練習メニュー</h2>
                    <ul className="space-y-3">
                      {active.items.map((item) => {
                        const menu = findMenu(item.menuId);
                        if (!menu) return null;
                        return (
                          <li key={item.id}>
                            <Link
                              href={`/family/menus/${item.id}`}
                              className="card block hover:border-brand"
                            >
                              <span className="block text-sm text-slate-600">
                                {categoryLabels[menu.category]}
                              </span>
                              <span className="block text-lg font-bold">{menu.name}</span>
                              <span className="mt-1 block text-slate-700">{menu.purpose}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                </>
              ) : (
                <section className="card">
                  <h2 className="font-bold">いまの練習メニューはありません</h2>
                  <p className="mt-1 text-slate-700">コーチから届くと、ここに表示されます。</p>
                </section>
              )}
              {upcoming.length > 0 && (
                <section className="card">
                  <h2 className="font-bold">配信予定</h2>
                  <ul className="mt-2 space-y-1">
                    {upcoming.map((assignment) => (
                      <li key={assignment.id}>
                        {formatDate(assignment.startDate)}から、新しいメニューが
                        {assignment.items.length}つ始まります。
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          );
        }}
      </StoreGate>
    </div>
  );
}
