import { LangSwitch } from "@/components/lang-switch";
import { canChooseLang, getOwnLang, translateFor } from "@/lib/i18n/server";
import Link from "next/link";
import { LogoutButton } from "@/components/account/logout-button";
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
  const t = translateFor(await getOwnLang());
  const choice = (await canChooseLang()) && <LangSwitch />;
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
          {!viewer && choice}
          {viewer && (
            <div className="-mr-2 flex shrink-0">
              <NoticeBell unread={unread} />
              <Link href="/guide" className={`${menuClass} flex items-center`}>
                {t("使い方")}
              </Link>
              <LogoutButton className={`${menuClass} cursor-pointer`} />
            </div>
          )}
        </div>
        {viewer && (
          <div className="-mr-2 flex items-center justify-between gap-2">
            <p className="truncate text-xs text-board-sub">
              {t("ログイン中：{name}", { name: viewer.name })}
              {own.length > 0 &&
                t("（{roles}）", {
                  roles: own.map(({ person }) => t(person)).join(t.lang === "en" ? ", " : "・"),
                })}
            </p>
            {choice}
          </div>
        )}
        {own.length > 1 && (
          <nav aria-label={t("画面の切り替え")} className="flex gap-1">
            {own.map(({ href, label }) => (
              <NavLink key={href} href={href}>
                {t(label)}
              </NavLink>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}
