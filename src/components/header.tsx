import Link from "next/link";
import { logout } from "@/actions/account";
import { getViewer, type Role } from "@/lib/viewer";
import { NavLink } from "./nav-link";

const sides: { role: Role; href: string; label: string }[] = [
  { role: "admin", href: "/admin", label: "管理" },
  { role: "coach", href: "/coach", label: "コーチ" },
  { role: "guardian", href: "/family", label: "保護者・選手" },
];

export async function Header() {
  const viewer = await getViewer();
  const own = sides.filter(({ role }) => viewer?.roles.includes(role));
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-2xl px-4 py-2">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="flex min-h-11 items-center font-bold">
            野球個別トレーニング
          </Link>
          {viewer && (
            <form action={logout}>
              <button
                type="submit"
                className="min-h-11 cursor-pointer rounded-lg px-3 text-sm font-bold text-slate-600 hover:bg-slate-100"
              >
                ログアウト
              </button>
            </form>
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
