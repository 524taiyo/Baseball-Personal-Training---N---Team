import Link from "next/link";
import { FamilyFrame } from "@/components/family/family-frame";
import { CoachName } from "@/components/player/assignment-summary";
import { EmptyCard } from "@/components/ui";
import {
  daysLeft,
  formatDate,
  formatPeriod,
  groupAssignments,
  todayInTokyo,
} from "@/lib/assignments";
import { areaLabels, areaNames, groupByArea } from "@/lib/menu-areas";
import { listContacts } from "@/lib/messages";
import { listFamilyAssignments, listMessageThreads, listSubmissions } from "@/lib/queries";
import { groupByMenu, isUnread } from "@/lib/submissions";

export default async function FamilyPage({ searchParams }: PageProps<"/family">) {
  return (
    <FamilyFrame path="/family" requested={(await searchParams).player}>
      {async (player) => {
        const today = todayInTokyo();
        const [assignments, submissions, threads] = await Promise.all([
          listFamilyAssignments(player.id),
          listSubmissions(player.id),
          listMessageThreads(player.id),
        ]);
        const contacts = listContacts(player.coaches, threads);
        const news = contacts.filter(({ unread }) => unread > 0);
        const { active, upcoming } = groupAssignments(assignments, today);
        const unread = groupByMenu(submissions.filter(isUnread)).map(([first]) => first!);
        return (
          <>
            {news.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-lg font-bold">コーチから連絡が届いています</h2>
                <ul className="list-card">
                  {news.map(({ id, name }) => (
                    <li key={id}>
                      <Link
                        href={`/family/messages/${id}?player=${player.id}`}
                        className="flex min-h-12 items-center px-4 py-3 font-bold text-alert hover:bg-slate-50"
                      >
                        {name}さんの連絡を読む
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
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
            {active.map((assignment) => (
              <section key={assignment.id} className="space-y-3">
                <h2 className="text-lg font-bold">いまの練習メニュー</h2>
                <div className="card space-y-3">
                  <div>
                    <p className="flex flex-wrap items-baseline justify-between gap-x-3 font-bold">
                      {formatPeriod(assignment)}
                      <span className="text-sm text-slate-700">
                        {daysLeft(assignment.end_date, today)}
                      </span>
                    </p>
                    <CoachName profile={assignment.coach} />
                  </div>
                  {assignment.comment && (
                    <div>
                      <h3 className="text-sm font-bold text-slate-600">コーチから</h3>
                      <p className="whitespace-pre-wrap">{assignment.comment}</p>
                    </div>
                  )}
                </div>
                {groupByArea(
                  assignment.items,
                  player.coaches.find(({ coach_id }) => coach_id === assignment.coach_id)?.areas,
                ).map(({ area, items }) => (
                  <div key={area} className="space-y-2">
                    <h3 className="font-bold text-brand">{areaLabels[area]}</h3>
                    <ul className="list-card">
                      {items.map(({ id, menu }) => (
                        <li key={id}>
                          <Link
                            href={`/family/menus/${id}`}
                            className="block px-4 py-3 hover:bg-slate-50"
                          >
                            <span className="block text-lg font-bold">{menu?.name}</span>
                            <span className="mt-1 block text-slate-700">{menu?.purpose}</span>
                            {menu && menu.areas.length > 1 && (
                              <span className="mt-1 block text-sm text-slate-600">
                                {areaNames(menu.areas)}
                              </span>
                            )}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </section>
            ))}
            {active.length === 0 && (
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
            {contacts.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-lg font-bold">コーチとの連絡</h2>
                <ul className="list-card">
                  {contacts.map(({ id, name, former }) => (
                    <li key={id}>
                      <Link
                        href={`/family/messages/${id}?player=${player.id}`}
                        className="flex min-h-12 items-center justify-between gap-3 px-4 py-3 font-bold hover:bg-slate-50"
                      >
                        {name}
                        <span className="shrink-0 text-sm text-brand">
                          {former || player.ended_at ? "読む" : "連絡する"}
                        </span>
                      </Link>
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
