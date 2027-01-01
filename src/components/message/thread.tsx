import { getT } from "@/lib/i18n/server";
import Link from "next/link";
import { MessageForm } from "@/components/message/message-form";
import { ThreadLive } from "@/components/message/thread-live";
import { EmptyCard } from "@/components/ui";
import { RECENT_MESSAGES } from "@/lib/messages";
import { listMessages } from "@/lib/queries";
import { formatDateTime } from "@/lib/submissions";

/** コーチ1人と、選手1人の家庭との連絡 */
export async function Thread({
  playerId,
  coachId,
  side,
  to,
  closed,
  all,
  allHref,
}: {
  playerId: string;
  coachId: string;
  side: "coach" | "family" | "admin";
  /** 送る相手の呼び名 */
  to: string;
  /** 送れないときの理由 */
  closed?: string;
  all: boolean;
  allHref: string;
}) {
  const t = await getT();
  const { messages, more } = await listMessages(
    playerId,
    coachId,
    all ? undefined : RECENT_MESSAGES,
  );
  const unread =
    side === "admin"
      ? undefined
      : messages.findLast(
          ({ from_coach, read_at }) => from_coach === (side === "family") && !read_at,
        );
  return (
    <>
      {side !== "admin" && (
        <p className="text-sm text-slate-700">
          {t(
            "見られるのは、このコーチ、保護者・選手、管理者です。送った後は、直したり消したりできません。",
          )}
        </p>
      )}
      {more && (
        <Link href={allHref} className="btn-secondary w-full">
          {t("以前の連絡を見る")}
        </Link>
      )}
      {messages.length === 0 && (
        <EmptyCard title={t("連絡はまだありません")}>
          {side === "admin" || closed ? undefined : t("下の欄に書いて送ってください。")}
        </EmptyCard>
      )}
      {messages.length > 0 && (
        <ol aria-label={t("連絡")} className="space-y-3">
          {messages.map(({ id, from_coach, body, created_at, sender }) => {
            const mine = from_coach === (side !== "family");
            return (
              <li key={id} className={`flex ${mine ? "justify-end" : ""}`}>
                <div
                  className={`max-w-[85%] rounded-xl border p-3 ${
                    mine ? "border-brand/30 bg-brand-soft" : "border-slate-200 bg-white"
                  }`}
                >
                  <p className="text-sm text-slate-700">
                    <span className="font-bold">
                      {sender?.display_name ?? t(from_coach ? "コーチ" : "保護者・選手")}
                    </span>
                    {t.lang === "en" ? " · " : "・"}
                    {formatDateTime(created_at, t.lang)}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap">{body}</p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {side !== "admin" &&
        (closed ? (
          <p className="card font-bold">{closed}</p>
        ) : (
          <MessageForm key={playerId + coachId} playerId={playerId} coachId={coachId} to={to} />
        ))}
      <ThreadLive
        playerId={playerId}
        coachId={coachId}
        lastId={messages.at(-1)?.id}
        unreadUntil={unread?.created_at}
      />
    </>
  );
}
