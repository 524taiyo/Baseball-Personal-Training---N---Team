import type { Enums } from "./database.types";
import { areaLabels, type MenuArea } from "./menu-areas";
import { parseTime, parseYouTubeId } from "./video";

export const videoSourceLabels: Record<Enums<"video_source">, string> = {
  own: "自分たちの動画",
  other: "他の人の動画",
};

type Parsed<Values, Errors> = { values: Values; errors?: undefined } | { errors: Errors };

export type MenuFields = {
  name: string;
  areas: MenuArea[];
  purpose: string;
  instructions: string[];
  tagIds: string[];
  video: { id: string; start: number; end: number } | null;
};
export type MenuErrors = Partial<
  Record<"name" | "areas" | "purpose" | "instructions" | "start" | "end", string>
>;

export function parseMenu(form: FormData): Parsed<MenuFields, MenuErrors> {
  const text = (name: string) => String(form.get(name) ?? "").trim();
  const errors: MenuErrors = {};

  const name = text("name");
  if (!name) errors.name = "メニュー名を入力してください。";
  else if (name.length > 100) errors.name = "メニュー名は100文字以内にしてください。";

  const areas = form.getAll("areas").map(String);
  if (areas.length === 0 || areas.some((area) => !Object.hasOwn(areaLabels, area))) {
    errors.areas = "分野を1つ以上選んでください。";
  }

  const purpose = text("purpose");
  if (!purpose) errors.purpose = "目的を入力してください。";
  else if (purpose.length > 500) errors.purpose = "目的は500文字以内にしてください。";

  const instructions = text("instructions")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (instructions.length === 0) errors.instructions = "やり方を入力してください。";
  else if (instructions.length > 20) errors.instructions = "やり方は20行以内にしてください。";
  else if (instructions.some((line) => line.length > 300)) {
    errors.instructions = "やり方は1行300文字以内にしてください。";
  }

  const videoId = text("video_id");
  const { start, end, errors: timeErrors } = parseSegmentTimes(text("start"), text("end"));
  if (videoId) Object.assign(errors, timeErrors);

  if (Object.keys(errors).length > 0) return { errors };
  return {
    values: {
      name,
      areas: areas as MenuArea[],
      purpose,
      instructions,
      tagIds: form.getAll("tags").map(String),
      video: videoId ? { id: videoId, start: start!, end: end! } : null,
    },
  };
}

export function parseSegmentTimes(startText: string, endText: string) {
  const start = parseTime(startText);
  const end = parseTime(endText);
  const errors: Pick<MenuErrors, "start" | "end"> = {};
  if (start === null) errors.start = "「0:15」のように、分:秒で入力してください。";
  if (end === null) errors.end = "「0:40」のように、分:秒で入力してください。";
  else if (start !== null && end <= start) errors.end = "終了は、開始より後の時間にしてください。";
  return { start, end, errors };
}

export type VideoFields = {
  youtube_id: string;
  title: string;
  source: Enums<"video_source">;
  terms_confirmed: boolean;
};
export type VideoErrors = Partial<Record<"url" | "title" | "source" | "terms", string>>;

export function parseVideo(form: FormData): Parsed<VideoFields, VideoErrors> {
  const text = (name: string) => String(form.get(name) ?? "").trim();
  const errors: VideoErrors = {};

  const youtubeId = parseYouTubeId(text("url"));
  if (!youtubeId) errors.url = "YouTubeの動画のURLを貼り付けてください。";

  const title = text("title");
  if (!title) errors.title = "動画の名前を入力してください。";
  else if (title.length > 100) errors.title = "動画の名前は100文字以内にしてください。";

  const source = text("source");
  const confirmed = form.get("terms") === "on";
  if (!Object.hasOwn(videoSourceLabels, source)) errors.source = "動画の種類を選んでください。";
  else if (source === "other" && !confirmed) {
    errors.terms = "利用条件を確認してから、チェックを付けてください。";
  }

  if (Object.keys(errors).length > 0) return { errors };
  return {
    values: {
      youtube_id: youtubeId!,
      title,
      source: source as VideoFields["source"],
      terms_confirmed: source === "other",
    },
  };
}

export function validateTagName(name: string): string | undefined {
  if (!name) return "タグの名前を入力してください。";
  if (name.length > 30) return "タグの名前は30文字以内にしてください。";
}
