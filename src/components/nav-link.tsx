"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, children }: { href: string; children: string }) {
  const current = usePathname().startsWith(href);
  return (
    <Link
      href={href}
      aria-current={current ? "true" : undefined}
      className={`flex min-h-11 items-center rounded-lg px-3 text-sm font-bold ${
        current ? "bg-brand-soft text-brand-dark" : "text-slate-600 hover:bg-slate-100"
      }`}
    >
      {children}
    </Link>
  );
}
