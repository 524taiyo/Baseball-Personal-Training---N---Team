const HOSTS = ["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"];

/** YouTubeのURLから動画IDを取り出す。YouTubeの動画でなければ null */
export function parseYouTubeId(input: string): string | null {
  const text = input.trim();
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  const [first, second] = url.pathname.split("/").filter(Boolean);
  let id: string | null | undefined;
  if (url.hostname === "youtu.be") id = first;
  else if (HOSTS.includes(url.hostname)) {
    if (first === "watch") id = url.searchParams.get("v");
    else if (["shorts", "embed", "live"].includes(first ?? "")) id = second;
  }
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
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

export type Segment = { youtubeId: string; start: number; end: number };

export function segmentLabel({ start, end }: Pick<Segment, "start" | "end">): string {
  return `${formatTime(start)}〜${formatTime(end)}`;
}

/** DBのメニューから区間を取り出す。動画がなければ null */
export function menuSegment(menu: {
  start_seconds: number | null;
  end_seconds: number | null;
  video: { youtube_id: string } | null;
}): Segment | null {
  if (!menu.video || menu.start_seconds === null || menu.end_seconds === null) return null;
  return { youtubeId: menu.video.youtube_id, start: menu.start_seconds, end: menu.end_seconds };
}

export function embedUrl({ youtubeId, start, end }: Segment): string {
  const params = new URLSearchParams({
    start: String(start),
    end: String(end),
    autoplay: "1",
    playsinline: "1",
    rel: "0",
  });
  return `https://www.youtube-nocookie.com/embed/${youtubeId}?${params}`;
}

export function watchUrl({ youtubeId, start }: Pick<Segment, "youtubeId" | "start">): string {
  return `https://www.youtube.com/watch?v=${youtubeId}&t=${start}s`;
}
