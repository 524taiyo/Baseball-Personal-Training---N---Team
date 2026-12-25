"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/admin", label: "利用者・選手" },
  { href: "/admin/menus", label: "メニュー" },
  { href: "/admin/videos", label: "動画" },
  { href: "/admin/tags", label: "タグ" },
];

export function AdminNav() {
  const path = usePathname();
  const current = tabs.findLast(({ href }) => path.startsWith(href))?.href;
  return (
    <nav aria-label="管理の切り替え" className="flex border-b border-slate-300">
      {tabs.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={href === current ? "page" : undefined}
          className={`flex min-h-11 flex-auto items-center justify-center border-b-4 px-1 text-sm font-bold ${
            href === current
              ? "border-brand text-brand-dark"
              : "border-transparent text-slate-600 hover:bg-slate-100"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
