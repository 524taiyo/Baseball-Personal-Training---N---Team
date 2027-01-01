import type { ReactNode } from "react";
import { JapaneseOnly } from "@/components/japanese-only";
import { SideNav } from "@/components/side-nav";
import { requireRole } from "@/lib/viewer";

// 各画面でも requireRole を呼ぶ（画面の移動だけでは layout が再実行されないため）
export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireRole("admin");
  return (
    <JapaneseOnly>
      <SideNav side="admin" />
      <div className="pt-6">{children}</div>
    </JapaneseOnly>
  );
}
