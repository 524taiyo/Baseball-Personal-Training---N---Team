"use client";

import { usePathname } from "next/navigation";
import { BoardTabs } from "@/components/board";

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
  const path = usePathname();
  const current = tabs[side].findLast(({ href }) => path.startsWith(href))?.href;
  return (
    <div className="board">
      <BoardTabs
        label={side === "admin" ? "管理の切り替え" : "コーチの切り替え"}
        tabs={tabs[side].map((tab) => ({ ...tab, current: tab.href === current }))}
      />
    </div>
  );
}
