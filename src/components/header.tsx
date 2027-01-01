import Link from "next/link";
import { logout } from "@/actions/account";
import { listNotices } from "@/lib/queries";
import { getViewer, type Role } from "@/lib/viewer";
import { Logo } from "./logo";
import { NoticeBell } from "./notice/notice-bell";
import { NavLink } from "./nav-link";

const sides: { role: Role; href: string; label: string; person: string }[] = [
  { role: "admin", href: "/admin", label: "管理", person: "管理者" },
  { role: "coach", href: "/coach", label: "コーチ", person: "コーチ" },
  { role: "guardian", href: "/family", label: "保護者・選手", person: "保護者・選手" },
];

const menuClass = "min-h-11 rounded-lg px-2 text-sm font-bold text-board-sub hover:bg-white/10";

export async function Header() {
  const viewer = await getViewer();
  const unread = viewer ? (await listNotices(viewer.id)).filter(({ read_at }) => !read_at) : [];
  const own = sides.filter(({ role }) => viewer?.roles.includes(role));
  return (
    <header className="site-header bg-board text-white">
      <div className="mx-auto max-w-2xl px-4 py-2">
        <div className="flex items-center justify-between gap-2">
          <Link href="/" className="flex min-h-11 items-center gap-2">
            <Logo className="size-7 shrink-0" />
            {/* 幅の狭い画面では、ロゴだけにする */}
            <span className="digits text-2xl tracking-wide max-[359px]:sr-only">BASE ONE</span>
          </Link>
          {viewer && (
            <div className="-mr-2 flex shrink-0">
              <NoticeBell unread={unread} />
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
        {viewer && (
          <p className="truncate text-xs text-board-sub">
            ログイン中：{viewer.name}
            {own.length > 0 && `（${own.map(({ person }) => person).join("・")}）`}
          </p>
        )}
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
