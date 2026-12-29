import type { ReactNode } from "react";
import { SideNav } from "@/components/side-nav";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <SideNav side="coach" />
      <div className="pt-6">{children}</div>
    </>
  );
}
