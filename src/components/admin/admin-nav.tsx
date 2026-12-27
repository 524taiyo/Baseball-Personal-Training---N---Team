"use client";

import { usePathname } from "next/navigation";
import { BoardTabs } from "@/components/board";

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
    <div className="board">
      <BoardTabs
        label="管理の切り替え"
        tabs={tabs.map((tab) => ({ ...tab, current: tab.href === current }))}
      />
    </div>
  );
}
