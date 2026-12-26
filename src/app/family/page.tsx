import Link from "next/link";
import { FamilyFrame } from "@/components/family/family-frame";
import { EmptyCard } from "@/components/ui";
import { formatDate, formatPeriod, groupAssignments, todayInTokyo } from "@/lib/assignments";
import { categoryLabels } from "@/lib/player-form";
import { listFamilyAssignments, listSubmissions } from "@/lib/queries";
import { groupByMenu, isUnread } from "@/lib/submissions";

export default async function FamilyPage({ searchParams }: PageProps<"/family">) {
  return (
    <FamilyFrame path="/family" requested={(await searchParams).player}>
      {async (player) => {
        const [assignments, submissions] = await Promise.all([
          listFamilyAssignments(player.id),
          listSubmissions(player.id),
        ]);
        const { active, upcoming } = groupAssignments(assignments, todayInTokyo());
        const unread = groupByMenu(submissions.filter(isUnread)).map(([first]) => first!);
        return (
          <>
            {unread.length > 0 && (
              <section className="rounded-xl bg-brand-soft p-4">
                <h2 className="font-bold text-brand-dark">コーチから返信が届いています</h2>
                <ul>
                  {unread.map(({ menu_id, menu }) => (
                    <li key={menu_id}>
                      <Link
                        href={`/family/videos/${menu_id}?player=${player.id}`}
                        className="inline-flex min-h-11 items-center font-bold text-brand underline"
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
                    {active.items.map(
                      ({ id, menu }) =>
                        menu && (
                          <li key={id}>
                            <Link
                              href={`/family/menus/${id}`}
                              className="card block hover:border-brand"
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
