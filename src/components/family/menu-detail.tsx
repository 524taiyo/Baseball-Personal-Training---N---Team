"use client";

import { BackLink } from "@/components/back-link";
import { StoreGate } from "@/components/store-gate";
import { categoryLabels, findMenu } from "@/data/menus";
import { statusOf } from "@/lib/assignments";

export function MenuDetail({ itemId }: { itemId: string }) {
  return (
    <StoreGate>
      {(assignments, today) => {
        const assignment = assignments.find(
          (candidate) =>
            statusOf(candidate, today) === "active" &&
            candidate.items.some((item) => item.id === itemId),
        );
        const item = assignment?.items.find((candidate) => candidate.id === itemId);
        const menu = item && findMenu(item.menuId);

        if (!assignment || !menu) {
          return (
            <div className="space-y-4">
              <BackLink href="/family">練習メニュー</BackLink>
              <div className="card">
                <h1 className="text-xl font-bold">このメニューは、いま表示できません</h1>
                <p className="mt-1 text-slate-700">
                  期間が終わったか、コーチが配信を取り消した可能性があります。
                </p>
              </div>
            </div>
          );
        }
        return (
          <article className="space-y-6">
            <div>
              <BackLink href={`/family?player=${assignment.playerId}`}>練習メニュー</BackLink>
              <p className="text-sm text-slate-600">{categoryLabels[menu.category]}</p>
              <h1 className="text-2xl font-bold">{menu.name}</h1>
            </div>
            <section className="card">
              <h2 className="font-bold">何のための練習？</h2>
              <p className="mt-2">{menu.purpose}</p>
            </section>
            <section className="card">
              <h2 className="font-bold">やり方</h2>
              <ol className="mt-2 list-decimal space-y-2 pl-6">
                {menu.instructions.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </section>
            {assignment.comment && (
              <section className="card">
                <h2 className="font-bold">コーチから</h2>
                <p className="mt-2 whitespace-pre-wrap">{assignment.comment}</p>
              </section>
            )}
          </article>
        );
      }}
    </StoreGate>
  );
}
