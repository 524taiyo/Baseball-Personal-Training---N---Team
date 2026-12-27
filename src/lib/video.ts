import type { Enums } from "./database.types";

export type VideoProvider = Enums<"video_provider">;
type VideoRef = { provider: VideoProvider; external_id: string };

export const providerLabels: Record<VideoProvider, string> = {
  youtube: "YouTube",
  instagram: "Instagram",
  x: "X",
};

const YOUTUBE_HOSTS = ["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"];
const INSTAGRAM_HOSTS = ["instagram.com", "www.instagram.com", "m.instagram.com"];
const X_HOSTS = ["x.com", "www.x.com", "mobile.x.com"].flatMap((host) => [
  host,
  host.replace("x.com", "twitter.com"),
]);

/** 動画のURLから、サービスと動画のIDを取り出す。使えるURLでなければ null */
export function parseVideoUrl(input: string): VideoRef | null {
  const text = input.trim();
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  const { hostname, pathname } = url;
  const find = (pattern: RegExp) => pattern.exec(pathname)?.[1];
  let provider: VideoProvider;
  let id: string | null | undefined;
  if (hostname === "youtu.be" || YOUTUBE_HOSTS.includes(hostname)) {
    provider = "youtube";
    if (hostname === "youtu.be") id = find(/^\/([^/]+)/);
    else if (/^\/watch\/?$/.test(pathname)) id = url.searchParams.get("v");
    else id = find(/^\/(?:shorts|embed|live)\/([^/]+)/);
    if (!id || !/^[A-Za-z0-9_-]{11}$/.test(id)) return null;
  } else if (INSTAGRAM_HOSTS.includes(hostname)) {
    provider = "instagram";
    // 投稿者の名前が前に付くURLもある
    id = find(/^\/(?:[A-Za-z0-9_.]+\/)?(?:p|reel|reels|tv)\/([A-Za-z0-9_-]{5,40})\/?$/);
  } else if (X_HOSTS.includes(hostname)) {
    provider = "x";
    id = find(/^\/(?:i\/web|[A-Za-z0-9_]+)\/status\/([0-9]{1,20})(?:\/|$)/);
  } else return null;
  return id ? { provider, external_id: id } : null;
}

/** 「1:05」「65」「1:02:03」を秒にする。読み取れなければ null */
export function parseTime(input: string): number | null {
  const parts = input.normalize("NFKC").trim().split(":");
  if (parts.length > 3 || parts.some((part) => !/^\d{1,5}$/.test(part))) return null;
  const numbers = parts.map(Number);
  if (numbers.slice(1).some((value) => value >= 60)) return null;
  return numbers.reduce((total, value) => total * 60 + value, 0);
}

export function formatTime(seconds: number): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  const [h, m, s] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** 時間がなければ、動画の全体を見る */
export type Segment = VideoRef & { time: { start: number; end: number } | null };

export function timeLabel(time: Segment["time"]): string | null {
  return time && `${formatTime(time.start)}〜${formatTime(time.end)}`;
}

/** DBのメニューから区間を取り出す。動画がなければ null */
export function menuSegment(menu: {
  start_seconds: number | null;
  end_seconds: number | null;
  video: VideoRef | null;
}): Segment | null {
  const { video, start_seconds: start, end_seconds: end } = menu;
  if (!video) return null;
  return { ...video, time: start === null || end === null ? null : { start, end } };
}

export function embedUrl({ provider, external_id: id, time }: Segment): string {
  if (provider === "instagram") return `https://www.instagram.com/p/${id}/embed/`;
  // dnt: 見た記録を、広告などの調整に使わせない
  if (provider === "x") return `https://platform.twitter.com/embed/Tweet.html?id=${id}&dnt=true`;
  const params = new URLSearchParams({
    ...(time && { start: String(time.start), end: String(time.end) }),
    autoplay: "1",
    playsinline: "1",
    rel: "0",
  });
  return `https://www.youtube-nocookie.com/embed/${id}?${params}`;
}

/** 元の投稿を開くURL */
export function watchUrl({ provider, external_id: id, time }: Segment): string {
  if (provider === "instagram") return `https://www.instagram.com/p/${id}/`;
  if (provider === "x") return `https://x.com/i/status/${id}`;
  return `https://www.youtube.com/watch?v=${id}${time ? `&t=${time.start}s` : ""}`;
}
