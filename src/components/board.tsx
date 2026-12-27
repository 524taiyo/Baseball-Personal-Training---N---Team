import Link from "next/link";
import type { ReactNode } from "react";

/** 画面の上に置く、スコアボード風の見出し */
export function Board({
  title,
  back,
  sub,
  top,
  children,
}: {
  title: string;
  back?: { href: string; label: string };
  sub?: string;
  /** 見出しの上に置くもの */
  top?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="board">
      {top}
      {back && <BoardBack {...back} />}
      <h1 className={`text-[1.75rem] leading-tight font-black ${back ? "" : "pt-2"}`}>{title}</h1>
      {sub && <p className="mt-1 text-sm text-board-sub">{sub}</p>}
      {children || <div className="h-4" />}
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

/** 盤面の下端に置く、画面の切り替え */
export function BoardTabs({
  label,
  tabs,
}: {
  label: string;
  tabs: { href: string; label: string; current: boolean }[];
}) {
  return (
    <nav aria-label={label} className="-mx-4 flex pt-3 sm:mx-0">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.current ? "page" : undefined}
          className={`flex min-h-12 flex-auto items-center justify-center border-b-4 px-1 font-bold ${
            tabs.length > 4 ? "text-sm" : ""
          } ${
            tab.current
              ? "border-accent text-white"
              : "border-transparent text-board-sub hover:bg-white/10"
          }`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

/** 現在の球速と目標の球速。棒は、目標までの近さ */
export function SpeedGauge({ speed, target }: { speed: number | null; target: number | null }) {
  if (speed === null || target === null) return null;
  return (
    <>
      <dl className="mt-3 flex items-end justify-between">
        <div className="flex flex-row-reverse items-end gap-2">
          <dt className="pb-1 text-xs text-board-sub">現在の球速</dt>
          <dd className="digits text-[3.25rem]">
            {speed}
            <span className="ml-1 text-lg">km/h</span>
          </dd>
        </div>
        <div className="flex items-end gap-2 text-accent">
          <dt className="pb-1 text-xs">目標</dt>
          <dd className="digits text-[2rem]">{target}</dd>
        </div>
      </dl>
      <div aria-hidden="true" className="mt-2 h-2 overflow-hidden bg-white/20">
        <div
          className="speed-bar h-full bg-accent"
          style={{ width: `${Math.min(100, (speed / target) * 100)}%` }}
        />
      </div>
    </>
  );
}
