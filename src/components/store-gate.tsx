"use client";

import type { ReactNode } from "react";
import { todayInTokyo } from "@/lib/assignments";
import { resetAssignments, useAssignments } from "@/lib/storage";
import type { Assignment } from "@/lib/types";

/** 配信データの読み込み中・エラーを表示し、読み込めたら children を描画する */
export function StoreGate({
  children,
}: {
  children: (assignments: Assignment[], today: string) => ReactNode;
}) {
  const store = useAssignments();

  if (store.status === "loading") {
    return (
      <div role="status" className="card h-32 animate-pulse motion-reduce:animate-none">
        <span className="text-slate-600">読み込み中…</span>
      </div>
    );
  }
  if (store.status === "error") {
    return (
      <div role="alert" className="card space-y-3">
        <h2 className="font-bold">配信データを読み込めませんでした</h2>
        {store.reason === "broken" ? (
          <>
            <p>保存されたデータが壊れています。消去すると、すべての配信がなくなります。</p>
            <button type="button" className="btn-danger" onClick={resetAssignments}>
              保存データを消去する
            </button>
          </>
        ) : (
          <p>ブラウザの設定でデータの保存が許可されているか確認し、ページを再読み込みしてください。</p>
        )}
      </div>
    );
  }
  return children(store.assignments, todayInTokyo());
}
