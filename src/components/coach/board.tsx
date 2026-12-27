import Link from "next/link";
import type { ReactNode } from "react";

/** 画面の上に置く、スコアボード風の見出し */
export function Board({
  title,
  back,
  sub,
  children,
}: {
  title: string;
  back?: { href: string; label: string };
  sub?: string;
  children?: ReactNode;
}) {
  return (
    <div className="board">
      {back && <BoardBack {...back} />}
      <h1 className={`text-[1.75rem] leading-tight font-black ${back ? "" : "pt-2"}`}>{title}</h1>
      {sub && <p className="mt-1 text-sm text-board-sub">{sub}</p>}
      {children ?? <div className="h-4" />}
    </div>
  );
}

export function BoardBack({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center text-sm font-bold text-board-sub hover:underline"
    >
      <span aria-hidden="true">←&nbsp;</span>
      {label}
    </Link>
  );
}

/** 数字と説明の組。hot は、対応が要る数字 */
export function BoardStats({
  stats,
}: {
  stats: { label: string; value: number; hot?: boolean }[];
}) {
  return (
    <dl className="mt-4 -mr-4 grid grid-cols-3 border-t border-white/20">
      {stats.map(({ label, value, hot }) => (
        <div
          key={label}
          className="flex flex-col-reverse justify-end border-white/20 py-3 not-first:border-l not-first:pl-4"
        >
          <dt className="mt-1 text-xs text-board-sub">{label}</dt>
          <dd className={`digits text-[2.75rem] ${hot ? "text-accent" : ""}`}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
