import { formatDate } from "./assignments";

/** 端末に出す通知。url は、押したときに開くアプリの中の画面 */
export type Notice = { title: string; body: string; url: string };

export type FamilyEvent =
  | { kind: "delivered"; startDate: string }
  | { kind: "feedback"; menuId: string }
  | { kind: "evaluated" }
  | { kind: "message"; coachId: string };
export type CoachEvent =
  { kind: "video"; menuId: string } | { kind: "photo" } | { kind: "message"; coachId: string };

type Player = { id: string; name: string };

/** 保護者・選手へ。many は、選手が2人以上いる家庭 */
export function familyNotice(
  event: FamilyEvent,
  coachName: string,
  player: Player,
  many: boolean,
  today: string,
): Notice {
  const query = `?player=${player.id}`;
  const [text, url] =
    event.kind === "delivered"
      ? [
          event.startDate > today
            ? `メニューの配信がありました。${formatDate(event.startDate)}から始まります。`
            : "メニューの配信がありました。確認してください。",
          `/family${query}`,
        ]
      : event.kind === "feedback"
        ? ["練習動画に返信がありました。", `/family/videos/${event.menuId}${query}`]
        : event.kind === "evaluated"
          ? ["写真の評価がありました。", `/family/photos${query}`]
          : ["新しい連絡があります。", `/family/messages/${event.coachId}${query}`];
  return {
    title: `${coachName}${coachName.endsWith("コーチ") ? "" : "コーチ"}から`,
    body: many ? `${player.name}さん：${text}` : text,
    url,
  };
}

/** 担当コーチへ */
export function coachNotice(event: CoachEvent, player: Player): Notice {
  const base = `/coach/players/${player.id}`;
  if (event.kind === "message") {
    return {
      title: `${player.name}さんから新しい連絡があります`,
      body: "確認してください。",
      url: `${base}/messages`,
    };
  }
  return event.kind === "video"
    ? {
        title: `${player.name}さんの練習動画が送信されました`,
        body: "確認して、返信してください。",
        url: `${base}/videos/${event.menuId}`,
      }
    : {
        title: `${player.name}さんの写真が登録されました`,
        body: "確認してください。",
        url: `${base}/photos`,
      };
}

export type PushSubscriptionInput = { endpoint: string; p256dh: string; auth: string };

/**
 * ブラウザから届いた送り先を確かめる。正しくなければ null。
 * 送り先のURLへサーバーから接続するため、通知の配信元として知られているホストだけに限る
 */
export function parsePushSubscription(input: unknown): PushSubscriptionInput | null {
  const { endpoint, keys } = (input ?? {}) as {
    endpoint?: unknown;
    keys?: { p256dh?: unknown; auth?: unknown };
  };
  if (typeof endpoint !== "string" || endpoint.length > 2000 || !URL.canParse(endpoint))
    return null;
  const { protocol, hostname, port, username } = new URL(endpoint);
  const known =
    hostname === "fcm.googleapis.com" ||
    hostname === "updates.push.services.mozilla.com" ||
    hostname.endsWith(".push.apple.com") ||
    hostname.endsWith(".notify.windows.com");
  if (protocol !== "https:" || port || username || !known) return null;
  const { p256dh, auth } = keys ?? {};
  if (typeof p256dh !== "string" || !/^[A-Za-z0-9_-]{87}=?$/.test(p256dh)) return null;
  if (typeof auth !== "string" || !/^[A-Za-z0-9_-]{22}(==)?$/.test(auth)) return null;
  return { endpoint, p256dh, auth };
}

/** 開いている画面が、そのお知らせの行き先か */
export function isNoticePage(url: string, pathname: string, player: string | null): boolean {
  const target = new URL(url, "https://example.com");
  return target.pathname === pathname && target.searchParams.get("player") === player;
}
