import type { ReactNode } from "react";
import { JapaneseOnly } from "@/components/japanese-only";

export default function CoachLayout({ children }: { children: ReactNode }) {
  return <JapaneseOnly>{children}</JapaneseOnly>;
}
