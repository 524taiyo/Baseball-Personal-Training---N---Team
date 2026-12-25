import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { requireRole } from "@/lib/viewer";

// 各画面でも requireRole を呼ぶ（画面の移動だけでは layout が再実行されないため）
export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireRole("admin");
  return (
    <div className="space-y-6">
      <AdminNav />
      {children}
    </div>
  );
}
