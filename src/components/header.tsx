"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const sides = [
  { href: "/coach", label: "コーチ" },
  { href: "/family", label: "保護者・選手" },
];

/** ログイン導入（Phase 2）までの仮の画面切り替え */
export function Header() {
  const pathname = usePathname();
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-x-4 px-4 py-2">
        <Link href="/" className="flex min-h-11 items-center font-bold">
          野球個別トレーニング
        </Link>
        <nav aria-label="画面の切り替え" className="flex gap-1">
          {sides.map(({ href, label }) => {
            const current = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={current ? "true" : undefined}
                className={`flex min-h-11 items-center rounded-lg px-3 text-sm font-bold ${
                  current ? "bg-brand-soft text-brand-dark" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
