import type { Enums } from "./database.types";
import { AREAS_REQUIRED, parseAreas, type MenuArea } from "./menu-areas";
import { ENGLISH_LIMITS, toLines, type MenuEnglish } from "./menu-english";
import { parseTime, parseVideoUrl, type Segment, type VideoProvider } from "./video";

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
  english: MenuEnglish | null;
  video: { id: string; time: Segment["time"] } | null;
};
export type MenuErrors = Partial<
  Record<
    | "name"
    | "areas"
    | "purpose"
    | "instructions"
    | "name_en"
    | "purpose_en"
    | "instructions_en"
    | "start"
    | "end",
    string
  >
>;

export function parseMenu(form: FormData): Parsed<MenuFields, MenuErrors> {
  const text = (name: string) => String(form.get(name) ?? "").trim();
  const errors: MenuErrors = {};

  const name = text("name");
  if (!name) errors.name = "メニュー名を入力してください。";
  else if (name.length > 100) errors.name = "メニュー名は100文字以内にしてください。";

  const areas = parseAreas(form);
  if (!areas) errors.areas = AREAS_REQUIRED;

  const purpose = text("purpose");
  if (!purpose) errors.purpose = "目的を入力してください。";
  else if (purpose.length > 500) errors.purpose = "目的は500文字以内にしてください。";

  const instructions = toLines(text("instructions"));
  if (instructions.length === 0) errors.instructions = "やり方を入力してください。";
  else if (instructions.length > 20) errors.instructions = "やり方は20行以内にしてください。";
  else if (instructions.some((line) => line.length > 300)) {
    errors.instructions = "やり方は1行300文字以内にしてください。";
  }

  const english = {
    name: text("name_en"),
    purpose: text("purpose_en"),
    instructions: toLines(text("instructions_en")),
  };
  const hasEnglish = Boolean(english.name || english.purpose || english.instructions.length > 0);
  if (hasEnglish) Object.assign(errors, validateEnglish(english));

  const videoId = text("video_id");
  const { time, errors: timeErrors } = parseSegmentTimes(
    text("start"),
    text("end"),
    text("video_provider") !== "youtube",
  );
  if (videoId) Object.assign(errors, timeErrors);

  if (Object.keys(errors).length > 0) return { errors };
  return {
    values: {
      name,
      areas: areas!,
      purpose,
      instructions,
      english: hasEnglish ? english : null,
      tagIds: form.getAll("tags").map(String),
      video: videoId ? { id: videoId, time } : null,
    },
  };
}

/** 英語は、なくてもよい。入れるなら3つともそろえる */
function validateEnglish({ name, purpose, instructions }: MenuEnglish): MenuErrors {
  const { lines, line } = ENGLISH_LIMITS;
  const errors: MenuErrors = {};
  if (!name) errors.name_en = "英語のメニュー名も入力してください。";
  else if (name.length > ENGLISH_LIMITS.name) {
    errors.name_en = `英語のメニュー名は${ENGLISH_LIMITS.name}文字以内にしてください。`;
  }
  if (!purpose) errors.purpose_en = "英語の目的も入力してください。";
  else if (purpose.length > ENGLISH_LIMITS.purpose) {
    errors.purpose_en = `英語の目的は${ENGLISH_LIMITS.purpose}文字以内にしてください。`;
  }
  if (instructions.length === 0) errors.instructions_en = "英語のやり方も入力してください。";
  else if (instructions.length > lines || instructions.some((text) => text.length > line)) {
    errors.instructions_en = `英語のやり方は${lines}行以内、1行${line}文字以内にしてください。`;
  }
  return errors;
}

/** optional: 時間を指定して再生できないサービスでは、空のままでもよい */
export function parseSegmentTimes(
  startText: string,
  endText: string,
  optional: boolean,
): { time: Segment["time"]; errors: Pick<MenuErrors, "start" | "end"> } {
  if (optional && !startText.trim() && !endText.trim()) return { time: null, errors: {} };
  const start = parseTime(startText);
  const end = parseTime(endText);
  const errors: Pick<MenuErrors, "start" | "end"> = {};
  if (start === null) errors.start = "「0:15」のように、分:秒で入力してください。";
  if (end === null) errors.end = "「0:40」のように、分:秒で入力してください。";
  else if (start !== null && end <= start) errors.end = "終了は、開始より後の時間にしてください。";
  const valid = start !== null && end !== null && end > start;
  return { time: valid ? { start, end } : null, errors };
}

export type VideoFields = {
  provider: VideoProvider;
  external_id: string;
  title: string;
  source: Enums<"video_source">;
  terms_confirmed: boolean;
};
export type VideoErrors = Partial<Record<"url" | "title" | "source" | "terms", string>>;

export function parseVideo(form: FormData): Parsed<VideoFields, VideoErrors> {
  const text = (name: string) => String(form.get(name) ?? "").trim();
  const errors: VideoErrors = {};

  const video = parseVideoUrl(text("url"));
  if (!video) errors.url = "YouTube・Instagram・Xの、動画1本のURLを貼り付けてください。";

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
      ...video!,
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
