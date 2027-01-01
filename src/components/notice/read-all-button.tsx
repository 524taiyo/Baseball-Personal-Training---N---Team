"use client";

import { useT } from "@/components/lang-provider";
import { useTransition } from "react";
import { markNoticesRead } from "@/actions/notices";

export function ReadAllButton({ ids }: { ids: string[] }) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      className="btn-secondary"
      disabled={pending}
      onClick={() => startTransition(() => markNoticesRead(ids))}
    >
      {t("すべて既読にする")}
    </button>
  );
}
