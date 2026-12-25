"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { StoreGate } from "@/components/store-gate";
import { findMenu } from "@/data/menus";
import { currentAssignments, formatPeriod } from "@/lib/assignments";
import { cancelAssignment } from "@/lib/storage";
import type { Assignment, Player } from "@/lib/types";

export function PlayerAssignments({
  player,
  justDelivered,
}: {
  player: Player;
  justDelivered: boolean;
}) {
  const router = useRouter();
  const [canceled, setCanceled] = useState(false);
  const message = canceled
    ? "配信を取り消しました。"
    : justDelivered
      ? `${player.name}さんに練習メニューを配信しました。`
      : "";

  function handleCanceled() {
    setCanceled(true);
    router.replace(`/coach/players/${player.id}`, { scroll: false });
  }

  return (
    <div className="space-y-6">
      <p
        role="status"
        className={message ? "rounded-lg bg-brand-soft p-4 font-bold text-brand-dark" : "sr-only"}
      >
        {message}
      </p>
      <Link href={`/coach/players/${player.id}/assign`} className="btn-primary w-full">
        練習メニューを作成する
      </Link>
      <StoreGate>
        {(assignments, today) => {
          const { active, upcoming } = currentAssignments(assignments, player.id, today);
          return (
            <>
              <section className="space-y-3">
                <h2 className="text-lg font-bold">配信中のメニュー</h2>
                {active ? (
                  <AssignmentCard assignment={active} onCanceled={handleCanceled} />
                ) : (
                  <p className="card text-slate-700">配信中のメニューはありません。</p>
                )}
              </section>
              {upcoming.length > 0 && (
                <section className="space-y-3">
                  <h2 className="text-lg font-bold">配信予定のメニュー</h2>
                  {upcoming.map((assignment) => (
                    <AssignmentCard
                      key={assignment.id}
                      assignment={assignment}
                      onCanceled={handleCanceled}
                    />
                  ))}
                </section>
              )}
            </>
          );
        }}
      </StoreGate>
    </div>
  );
}

function AssignmentCard({
  assignment,
  onCanceled,
}: {
  assignment: Assignment;
  onCanceled: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [failed, setFailed] = useState(false);
  const titleId = `cancel-${assignment.id}`;

  function handleCancel() {
    if (cancelAssignment(assignment.id)) {
      dialog.current?.close();
      onCanceled();
    } else {
      setFailed(true);
    }
  }

  return (
    <article className="card space-y-4">
      <h3 className="font-bold">{formatPeriod(assignment)}</h3>
      <ul className="list-disc space-y-1 pl-5">
        {assignment.items.map((item) => (
          <li key={item.id}>{findMenu(item.menuId)?.name ?? "（表示できないメニュー）"}</li>
        ))}
      </ul>
      {assignment.comment && (
        <div>
          <h4 className="text-sm font-bold text-slate-600">コメント</h4>
          <p className="whitespace-pre-wrap">{assignment.comment}</p>
        </div>
      )}
      <button type="button" className="btn-secondary" onClick={() => dialog.current?.showModal()}>
        配信を取り消す
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        onClose={() => setFailed(false)}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl p-6 backdrop:bg-slate-900/50"
      >
        <h2 id={titleId} className="text-lg font-bold">
          この配信を取り消しますか？
        </h2>
        <p className="mt-2">
          {formatPeriod(assignment)}のメニューが、保護者・選手の画面から消えます。元に戻すことはできません。
        </p>
        {failed && (
          <p role="alert" className="mt-3 font-bold text-red-700">
            取り消しを保存できませんでした。もう一度お試しください。
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" className="btn-secondary" onClick={() => dialog.current?.close()}>
            配信を続ける
          </button>
          <button type="button" className="btn-danger" onClick={handleCancel}>
            取り消す
          </button>
        </div>
      </dialog>
    </article>
  );
}
