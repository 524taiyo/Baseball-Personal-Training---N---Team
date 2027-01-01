"use client";

import { usePathname } from "next/navigation";
import { BoardTabs } from "@/components/board";
import { useT } from "@/components/lang-provider";

const tabs = {
  admin: [
    { href: "/admin", label: "利用者・選手" },
    { href: "/admin/menus", label: "メニュー" },
    { href: "/admin/videos", label: "動画" },
    { href: "/admin/tags", label: "タグ" },
  ],
  coach: [
    { href: "/coach", label: "担当選手" },
    { href: "/coach/menus", label: "メニュー" },
    { href: "/coach/videos", label: "見本の動画" },
    { href: "/coach/tags", label: "タグ" },
  ],
};

export function SideNav({ side }: { side: keyof typeof tabs }) {
  const t = useT();
  const path = usePathname();
  const current = tabs[side].findLast(({ href }) => path.startsWith(href))?.href;
  return (
    <div className="board">
      <BoardTabs
        label={side === "admin" ? t("管理の画面の切り替え") : t("コーチの画面の切り替え")}
        tabs={tabs[side].map((tab) => ({
          ...tab,
          label: t(tab.label),
          current: tab.href === current,
        }))}
      />
    </div>
  );
}
