import Link from "next/link";
import { logout } from "@/actions/account";
import { getViewer, type Role } from "@/lib/viewer";
import { Logo } from "./logo";
import { NavLink } from "./nav-link";

const sides: { role: Role; href: string; label: string }[] = [
  { role: "admin", href: "/admin", label: "管理" },
  { role: "coach", href: "/coach", label: "コーチ" },
  { role: "guardian", href: "/family", label: "保護者・選手" },
];

const menuClass = "min-h-11 rounded-lg px-2 text-sm font-bold text-board-sub hover:bg-white/10";

export async function Header() {
  const viewer = await getViewer();
  const own = sides.filter(({ role }) => viewer?.roles.includes(role));
  return (
    <header className="site-header bg-board text-white">
      <div className="mx-auto max-w-2xl px-4 py-2">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="flex min-h-11 items-center gap-2 text-sm font-bold sm:text-base"
          >
            <Logo className="size-7 shrink-0" />
            野球個別トレーニング
          </Link>
          {viewer && (
            <div className="-mr-2 flex shrink-0">
              <Link href="/guide" className={`${menuClass} flex items-center`}>
                使い方
              </Link>
              <form action={logout}>
                <button type="submit" className={`${menuClass} cursor-pointer`}>
                  ログアウト
                </button>
              </form>
            </div>
          )}
        </div>
        {own.length > 1 && (
          <nav aria-label="画面の切り替え" className="flex gap-1">
            {own.map(({ href, label }) => (
              <NavLink key={href} href={href}>
                {label}
              </NavLink>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}
