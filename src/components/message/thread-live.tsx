"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { markMessagesRead } from "@/actions/messages";

const REFRESH_MS = 20_000;

/** 最新の連絡まで送り、届いた分を既読にし、開いている間は新しい連絡を取りに行く */
export function ThreadLive({
  playerId,
  coachId,
  lastId,
  unreadUntil,
}: {
  playerId: string;
  coachId: string;
  lastId: string | undefined;
  /** 未読の最後の時刻。管理者には渡さない */
  unreadUntil: string | undefined;
}) {
  const router = useRouter();
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (lastId) end.current?.scrollIntoView({ block: "end" });
  }, [lastId]);

  useEffect(() => {
    if (unreadUntil) void markMessagesRead(playerId, coachId, unreadUntil);
  }, [playerId, coachId, unreadUntil]);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);

  return <div ref={end} />;
}
