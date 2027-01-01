import { formatDate } from "./assignments";
import { japanese, type Translate } from "./i18n/translate";

/** 端末に出す通知。url は、押したときに開くアプリの中の画面 */
export type Notice = { title: string; body: string; url: string };

export type FamilyEvent =
  | { kind: "delivered"; startDate: string }
  | { kind: "feedback"; menuId: string }
  | { kind: "message"; coachId: string };
export type CoachEvent = { kind: "video"; menuId: string } | { kind: "message"; coachId: string };

type Player = { id: string; name: string };

/** 保護者・選手へ。many は、選手が2人以上いる家庭 */
export function familyNotice(
  event: FamilyEvent,
  coachName: string,
  player: Player,
  many: boolean,
  today: string,
  t: Translate = japanese,
): Notice {
  const query = `?player=${player.id}`;
  const [text, url] =
    event.kind === "delivered"
      ? [
          event.startDate > today
            ? t("メニューの配信がありました。{date}から始まります。", {
                date: formatDate(event.startDate, t.lang),
              })
            : t("メニューの配信がありました。確認してください。"),
          `/family${query}`,
        ]
      : event.kind === "feedback"
        ? [t("練習動画に返信がありました。"), `/family/videos/${event.menuId}${query}`]
        : [t("新しい連絡があります。"), `/family/messages/${event.coachId}${query}`];
  return {
    title: t("{name}コーチから", { name: coachName.replace(/コーチ$/, "") }),
    body: many ? t("{name}さん：{text}", { name: player.name, text: text! }) : text!,
    url: url!,
  };
}

/** 担当コーチへ */
export function coachNotice(event: CoachEvent, player: Player, t: Translate = japanese): Notice {
  const base = `/coach/players/${player.id}`;
  if (event.kind === "message") {
    return {
      title: t("{name}さんから新しい連絡があります", { name: player.name }),
      body: t("確認してください。"),
      url: `${base}/messages`,
    };
  }
  return {
    title: t("{name}さんの練習動画が送信されました", { name: player.name }),
    body: t("確認して、返信してください。"),
    url: `${base}/videos/${event.menuId}`,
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
