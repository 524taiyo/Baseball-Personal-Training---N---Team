import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { validateAccount, validatePassword } from "../account-form";
import { daysLeft, formatDate, formatPeriod, validateDraft } from "../assignments";
import { PLAYER_CONSENT_VERSION, playerConsentText } from "../consent";
import { commonGuides, roleGuides } from "../guide";
import { parseMeasurement } from "../measurements";
import { areaLabels, areaNames } from "../menu-areas";
import { parseMenu, parseVideo, validateTagName, videoSourceLabels } from "../menu-form";
import { validateMessage } from "../messages";
import { coachNotice, familyNotice } from "../notices";
import {
  batsLabels,
  categoryLabels,
  numberFields,
  parsePlayer,
  playerSummary,
  POSITIONS,
  throwsLabels,
} from "../player-form";
import { formatDateTime, validateChoice, validateDuration, validateFile } from "../submissions";
import { en, enLong, enStaff } from "./en";
import { japanese, makeTranslate } from "./translate";

const all = { ...en, ...enStaff, ...enLong };
const t = makeTranslate("en", all);
const isJapanese = (text: string) => /[ぁ-んァ-ヶ一-龠]/.test(text);

test("画面に書いた文は、すべて英語がある", () => {
  const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter(
    (file) => /\.tsx?$/.test(file) && !file.endsWith(".test.ts"),
  );
  const missing = files.flatMap((file) =>
    [...readFileSync(`src/${file}`, "utf8").matchAll(/\bt\(([^]*?)\)/g)]
      // t(a ? "…" : "…") の中の文も調べる
      .flatMap(([, inside]) => [...inside!.matchAll(/"((?:[^"\\]|\\.)*)"/g)])
      .map(([, text]) => text!)
      .filter((text) => isJapanese(text) && !Object.hasOwn(all, text))
      .map((text) => `${file}: ${text}`),
  );
  expect(missing).toEqual([]);
});

test("差し込む言葉と数字が、日本語と英語でそろっている", () => {
  const names = (text: string) => [...new Set(text.match(/\{\w+\}/g))].sort();
  for (const [ja, english] of Object.entries(all)) {
    expect(names(english), ja).toEqual(names(ja));
    expect(isJapanese(english), ja).toBe(false);
  }
});

test("入力の誤りの案内と、選ぶ言葉は、すべて英語になる", () => {
  const form = (values: Record<string, string>) => {
    const data = new FormData();
    Object.entries(values).forEach(([name, value]) => data.set(name, value));
    return data;
  };
  const numbers = (value: string) =>
    Object.fromEntries(numberFields.map(({ name }) => [name, value]));
  const messages = [
    ...Object.values(validateAccount({ name: "", email: "", password: "" })),
    ...Object.values(validateAccount({ name: "あ".repeat(51), email: "", password: "" })),
    validatePassword("あ".repeat(30)),
    ...Object.values(parsePlayer(form({})).errors!),
    ...Object.values(
      parsePlayer(
        form({ name: "あ".repeat(51), injury_notes: "あ".repeat(1001), ...numbers("999") }),
      ).errors!,
    ),
    ...Object.values(parseMeasurement(form({})).errors!),
    ...Object.values(parseMeasurement(form(numbers("999"))).errors!),
    validateMessage(""),
    validateMessage("あ".repeat(1001)),
    validateChoice({ name: "a.txt", type: "", size: 1 }),
    validateChoice({ name: "a.mp4", type: "", size: 0 }),
    validateFile({ name: "a.mp4", type: "", size: 1e9 }),
    validateDuration(null),
    validateDuration(21),
    daysLeft("2027-01-02", "2027-01-02"),
    daysLeft("2027-01-03", "2027-01-02"),
    daysLeft("2027-01-09", "2027-01-02"),
    ...numberFields.flatMap(({ label, unit }) => [label, `${label}（${unit}）`]),
    ...[areaLabels, throwsLabels, batsLabels, categoryLabels].flatMap(Object.values),
    ...POSITIONS,
  ];
  const draft = { menuIds: [], startDate: "", weeks: 1, comment: "あ".repeat(501) } as const;
  const period = { start_date: "2027-01-01", end_date: "2027-01-07", canceled_at: null };
  messages.push(
    ...Object.values(validateDraft({ ...draft, menuIds: [] }, [], "2027-01-02", t)),
    ...["2027-01-01", "2027-01-02"].flatMap((startDate) =>
      Object.values(validateDraft({ ...draft, menuIds: [], startDate }, [period], "2027-01-02", t)),
    ),
    ...[
      {},
      { name: "あ", name_en: "a", start: "1", video_id: "v", video_provider: "youtube" },
      { name_en: "a".repeat(999), purpose_en: "a".repeat(9999), instructions_en: "a".repeat(999) },
      { name: "あ".repeat(101), purpose: "あ".repeat(501), instructions: "あ".repeat(301) },
      { instructions: "あ\n".repeat(21), start: "0:20", end: "0:10", video_id: "v" },
    ].flatMap((values) => Object.values(parseMenu(form(values as Record<string, string>)).errors!)),
    ...Object.values(parseVideo(form({})).errors!),
    ...Object.values(parseVideo(form({ title: "あ".repeat(101), source: "other" })).errors!),
    validateTagName(""),
    validateTagName("あ".repeat(31)),
    ...Object.values(videoSourceLabels),
  );
  const left = messages.map((text) => t(text ?? "文がない")).filter(isJapanese);
  expect(left).toEqual([]);
});

test("数字を含む文と、同じ言葉だけの文を訳す", () => {
  expect(t("残り5日")).toBe("5 days left");
  expect(t("残り1日")).toBe("1 day left");
  expect(t("身長は100〜220cmの数字で入力してください。")).toBe(
    "Enter a height from 100 to 220 cm.",
  );
  expect(t("コーチが書いた、訳のない文 3")).toBe("コーチが書いた、訳のない文 3");
  expect(t("{name}さんの動画", { name: "{name}" })).toBe("{name}’s videos");
  expect(japanese("残り5日")).toBe("残り5日");
});

test("日付・分野・選手の説明を、英語の書き方にする", () => {
  expect(formatDate("2027-01-02", "en")).toBe("Sat, Jan 2");
  expect(formatPeriod({ start_date: "2027-01-02", end_date: "2027-01-08" }, "en")).toBe(
    "Sat, Jan 2 – Fri, Jan 8",
  );
  expect(formatDateTime("2027-01-02T06:05:00Z", "en")).toMatch(/^Jan 2, 3:05\sPM$/);
  expect(areaNames(["pitching", "fielding"], t)).toBe("Pitching, Fielding");
  expect(playerSummary({ positions: ["投手", "外野手"], throws: "right", bats: "both" }, t)).toBe(
    "Pitcher, Outfield · Throws right / Switch hitter",
  );
});

test("英語を選んだ人への通知は、英語の文になる", () => {
  const player = { id: "p", name: "見本 太郎" };
  const notice = (many: boolean, startDate = "2027-01-01") =>
    familyNotice({ kind: "delivered", startDate }, "見本コーチ", player, many, "2027-01-01", t);
  expect(notice(false)).toMatchObject({
    title: "From Coach 見本",
    body: "A new practice plan has arrived. Please take a look.",
  });
  expect(notice(true, "2027-01-02").body).toBe(
    "見本 太郎: A new practice plan has arrived. It starts on Sat, Jan 2.",
  );
});

test("英語を選んだコーチへの通知は、英語の文になる", () => {
  const player = { id: "p", name: "見本 太郎" };
  expect(coachNotice({ kind: "video", menuId: "m" }, player, t)).toMatchObject({
    title: "見本 太郎 sent a practice video",
    body: "Please review it and reply.",
  });
  expect(coachNotice({ kind: "message", coachId: "c" }, player, t).title).toBe(
    "New message from 見本 太郎",
  );
});

test("保護者・選手の端末に送る訳に、コーチと管理者だけの文を混ぜない", () => {
  expect(Object.keys(enStaff).filter((text) => Object.hasOwn(en, text))).toEqual([]);
});

test("使い方と同意の説明は、すべて英語がある", () => {
  const guides = [...commonGuides, ...roleGuides.flatMap(({ guides }) => guides)];
  const texts = guides.flatMap(({ title, note, steps }) => [
    title,
    ...(note ? [note] : []),
    ...steps.map(({ text }) => text),
  ]);
  expect(texts.filter((text) => !Object.hasOwn(all, text))).toEqual([]);

  const consent = playerConsentText(PLAYER_CONSENT_VERSION, "en");
  expect(consent).toHaveLength(playerConsentText(PLAYER_CONSENT_VERSION).length);
  expect(consent.some(({ title, body }) => isJapanese(title + body))).toBe(false);
  // 前の版には訳がないので、日本語のまま出す
  expect(playerConsentText(1, "en")).toEqual(playerConsentText(1));
});
