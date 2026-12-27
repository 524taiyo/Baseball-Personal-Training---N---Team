"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, children }: { href: string; children: string }) {
  const current = usePathname().startsWith(href);
  return (
    <Link
      href={href}
      aria-current={current ? "true" : undefined}
      className={`flex min-h-11 items-center border-b-4 px-3 text-sm font-bold ${
        current ? "border-accent text-white" : "border-transparent text-board-sub hover:bg-white/10"
      }`}
    >
      {children}
    </Link>
  );
}
