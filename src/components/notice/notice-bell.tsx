"use client";

import { useT } from "@/components/lang-provider";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { isNoticePage } from "@/lib/notices";

export type NoticeItem = {
  id: string;
  title: string;
  body: string;
  url: string;
  created_at: string;
};

const SHOWN = 3;
const CLOSED_KEY = "notices-closed";
const CLOSED_EVENT = "notices-closed";

function subscribe(onChange: () => void) {
  window.addEventListener(CLOSED_EVENT, onChange);
  return () => window.removeEventListener(CLOSED_EVENT, onChange);
}

function readClosed(): string {
  try {
    return localStorage.getItem(CLOSED_KEY) ?? "";
  } catch {
    return "";
  }
}

/** ベルの印と、画面の下に出す未読のお知らせ。行き先の画面を開いた分は既読になる */
export function NoticeBell({ unread: loaded }: { unread: NoticeItem[] }) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const player = useSearchParams().get("player");
  // 閉じた時刻より後に届いた分だけを出す。閉じた分も一覧には残る
  const closed = useSyncExternalStore(subscribe, readClosed, () => null);

  // 画面を移っても見出しは読み直されないので、ここで既読にした分を覚えておく
  const [read, setRead] = useState<string[]>([]);
  const isHere = ({ url }: NoticeItem) => isNoticePage(url, pathname, player);
  const rest = loaded.filter(({ id }) => !read.includes(id));
  const here = rest
    .filter(isHere)
    .map(({ id }) => id)
    .join();
  const unread = rest.filter((notice) => !isHere(notice));
  useEffect(() => {
    if (!here) return;
    const ids = here.split(",");
    fetch("/api/notices", { method: "POST", body: JSON.stringify({ ids }), keepalive: true })
      .then(({ ok }) => ok && setRead((current) => [...current, ...ids]))
      // 失敗しても未読のまま残るだけなので、知らせない
      .catch(() => {});
  }, [here]);

  useEffect(() => {
    // 開いている間に届いた通知（sw.js が知らせる）と、アプリに戻ったときに取り直す
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", refresh);
    navigator.serviceWorker?.addEventListener("message", refresh);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      navigator.serviceWorker?.removeEventListener("message", refresh);
    };
  }, [router]);

  // サーバーでは、閉じたかどうかが分からないので出さない
  const fresh =
    closed === null || pathname === "/notices"
      ? []
      : unread.filter(({ created_at }) => Date.parse(created_at) > Number(closed));

  function close() {
    try {
      localStorage.setItem(CLOSED_KEY, String(Date.parse(fresh[0]!.created_at)));
    } catch {
      // 保存できない設定のブラウザでは、閉じても次の画面でまた出る
    }
    window.dispatchEvent(new Event(CLOSED_EVENT));
  }

  return (
    <>
      <Link
        href="/notices"
        aria-label={
          unread.length > 0
            ? t("お知らせ（未読{count}件）", { count: unread.length })
            : t("お知らせ")
        }
        className="relative flex size-11 items-center justify-center rounded-lg text-board-sub hover:bg-white/10"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-6 fill-none stroke-current"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M6 17V11a6 6 0 0 1 12 0v6l2 1H4ZM10 21h4" />
        </svg>
        {unread.length > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-0.5 right-0 min-w-5 rounded-full bg-accent px-1 text-center text-xs leading-5 font-bold text-board"
          >
            {unread.length}
          </span>
        )}
      </Link>
      {fresh.length > 0 && (
        <section
          aria-label={t("新しいお知らせ")}
          data-notice-popup
          className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        >
          <div className="mx-auto max-w-xl overflow-hidden rounded-xl border border-slate-300 bg-white text-slate-900 shadow-lg">
            <div className="flex items-center justify-between bg-board pl-4 text-white">
              <h2 className="font-bold">{t("新しいお知らせ")}</h2>
              <button
                type="button"
                onClick={close}
                className="min-h-11 cursor-pointer px-4 text-sm font-bold text-board-sub hover:bg-white/10"
              >
                {t("閉じる")}
              </button>
            </div>
            <ul className="divide-y divide-slate-200">
              {fresh.slice(0, SHOWN).map(({ id, title, body, url }) => (
                <li key={id}>
                  <Link
                    href={url}
                    className="flex min-h-14 items-center justify-between gap-3 px-4 py-2 hover:bg-slate-50"
                  >
                    <span>
                      <span className="block font-bold">{title}</span>
                      <span className="block text-sm text-slate-700">{body}</span>
                    </span>
                    <span className="shrink-0 text-sm font-bold text-alert">{t("見る")}</span>
                  </Link>
                </li>
              ))}
            </ul>
            {fresh.length > SHOWN && (
              <Link
                href="/notices"
                className="flex min-h-11 items-center justify-center border-t border-slate-200 text-sm font-bold text-brand"
              >
                {t("ほかに{count}件のお知らせを見る", { count: fresh.length - SHOWN })}
              </Link>
            )}
          </div>
        </section>
      )}
    </>
  );
}
