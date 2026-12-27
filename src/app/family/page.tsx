import Link from "next/link";
import { FamilyFrame } from "@/components/family/family-frame";
import { EmptyCard } from "@/components/ui";
import {
  daysLeft,
  formatDate,
  formatPeriod,
  groupAssignments,
  todayInTokyo,
} from "@/lib/assignments";
import { categoryLabels } from "@/lib/player-form";
import { listFamilyAssignments, listSubmissions } from "@/lib/queries";
import { groupByMenu, isUnread } from "@/lib/submissions";

export default async function FamilyPage({ searchParams }: PageProps<"/family">) {
  return (
    <FamilyFrame path="/family" requested={(await searchParams).player}>
      {async (player) => {
        const today = todayInTokyo();
        const [assignments, submissions] = await Promise.all([
          listFamilyAssignments(player.id),
          listSubmissions(player.id),
        ]);
        const { active, upcoming } = groupAssignments(assignments, today);
        const unread = groupByMenu(submissions.filter(isUnread)).map(([first]) => first!);
        return (
          <>
            {unread.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-lg font-bold">コーチから返信が届いています</h2>
                <ul className="list-card">
                  {unread.map(({ menu_id, menu }) => (
                    <li key={menu_id}>
                      <Link
                        href={`/family/videos/${menu_id}?player=${player.id}`}
                        className="flex min-h-12 items-center px-4 py-3 font-bold text-alert hover:bg-slate-50"
                      >
                        {menu?.name}の返信を読む
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {active ? (
              <>
                <section className="card space-y-3">
                  <div>
                    <h2 className="text-sm font-bold text-slate-600">練習する期間</h2>
                    <p className="flex flex-wrap items-baseline justify-between gap-x-3 font-bold">
                      {formatPeriod(active)}
                      <span className="text-sm text-slate-700">
                        {daysLeft(active.end_date, today)}
                      </span>
                    </p>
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
                  <ul className="list-card">
                    {active.items.map(
                      ({ id, menu }) =>
                        menu && (
                          <li key={id}>
                            <Link
                              href={`/family/menus/${id}`}
                              className="block px-4 py-3 hover:bg-slate-50"
                            >
                              <span className="block text-sm text-slate-600">
                                {categoryLabels[menu.category]}
                              </span>
                              <span className="block text-lg font-bold">{menu.name}</span>
                              <span className="mt-1 block text-slate-700">{menu.purpose}</span>
                            </Link>
                          </li>
                        ),
                    )}
                  </ul>
                </section>
              </>
            ) : (
              <EmptyCard title="いまの練習メニューはありません">
                コーチから届くと、ここに表示されます。
              </EmptyCard>
            )}
            {upcoming.length > 0 && (
              <section className="card">
                <h2 className="font-bold">配信予定</h2>
                <ul className="mt-2 space-y-1">
                  {upcoming.map((assignment) => (
                    <li key={assignment.id}>
                      {formatDate(assignment.start_date)}から、新しいメニューが
                      {assignment.items.length}つ始まります。
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        );
      }}
    </FamilyFrame>
  );
}
