import { getT } from "@/lib/i18n/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Board } from "@/components/board";
import { ReadAllButton } from "@/components/notice/read-all-button";
import { EmptyCard } from "@/components/ui";
import { listNotices } from "@/lib/queries";
import { formatDateTime } from "@/lib/submissions";
import { getViewer } from "@/lib/viewer";

export default async function NoticesPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/notices");
  const notices = await listNotices(viewer.id);
  const t = await getT();
  const unread = notices.filter(({ read_at }) => !read_at).map(({ id }) => id);
  return (
    <div className="space-y-6">
      <Board
        title={t("お知らせ")}
        sub={t("押すと、その画面が開きます。30日たつと消えます。")}
        back={{ href: "/", label: t("最初の画面") }}
      />
      {unread.length > 0 && <ReadAllButton ids={unread} />}
      {notices.length === 0 ? (
        <EmptyCard title={t("お知らせはありません")}>
          {t("配信や連絡が届くと、ここに表示されます。")}
        </EmptyCard>
      ) : (
        <ul className="list-card">
          {notices.map(({ id, title, body, url, created_at, read_at }) => (
            <li key={id}>
              <Link
                href={url}
                className="flex min-h-16 items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50"
              >
                <span>
                  <span className={`block ${read_at ? "" : "font-bold"}`}>{title}</span>
                  <span className="block text-sm text-slate-700">{body}</span>
                  <span className="block text-sm text-slate-600">
                    {formatDateTime(created_at, t.lang)}
                  </span>
                </span>
                {!read_at && (
                  <span className="shrink-0 text-sm font-bold text-alert">{t("未読")}</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
