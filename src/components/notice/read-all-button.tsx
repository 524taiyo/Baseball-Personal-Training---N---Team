"use client";

import { useTransition } from "react";
import { markNoticesRead } from "@/actions/notices";

export function ReadAllButton({ ids }: { ids: string[] }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      className="btn-secondary"
      disabled={pending}
      onClick={() => startTransition(() => markNoticesRead(ids))}
    >
      すべて既読にする
    </button>
  );
}
