import { describe, expect, it } from "vitest";
import {
  groupByMenu,
  isUnread,
  isUnreviewed,
  MAX_BYTES,
  validateChoice,
  validateDuration,
  validateFile,
  videoFormat,
} from "./submissions";

describe("提出できる動画", () => {
  it.each([
    ["iPhone", "IMG_1.MOV", "video/quicktime", "mov"],
    ["Android", "a.mp4", "video/mp4", "mp4"],
    ["種類が空の端末", "a.MP4", "", "mp4"],
    ["詳細付きの種類", "a", "video/webm;codecs=vp9", "webm"],
  ])("%s の形式を判定する", (_, name, type, extension) => {
    expect(videoFormat({ name, type })?.extension).toBe(extension);
  });
  it("動画以外・空・大きすぎるものを断る", () => {
    const file = { name: "a.mp4", type: "video/mp4", size: MAX_BYTES };
    expect(validateFile(file)).toBeNull();
    expect(validateFile({ ...file, size: MAX_BYTES + 1 })).toContain("50MB");
    // 選ぶときは、大きくてもよい（送る前に小さくするため）
    expect(validateChoice({ ...file, size: MAX_BYTES + 1 })).toBeNull();
    expect(validateChoice({ ...file, size: 0 })).not.toBeNull();
    expect(validateFile({ ...file, size: 0 })).not.toBeNull();
    expect(validateFile({ ...file, name: "a.mp4", type: "image/png" })).not.toBeNull();
    expect(validateFile({ ...file, name: "constructor", type: "" })).not.toBeNull();
  });
  it("10秒までを受け付け、長さが分からないものは断る", () => {
    expect([1, 10, 10.4].map(validateDuration)).toEqual([null, null, null]);
    expect(validateDuration(11.2)).toContain("12秒");
    for (const value of [null, Infinity, NaN, 0]) expect(validateDuration(value)).not.toBeNull();
  });
});

describe("提出のまとめ方", () => {
  const item = (menu_id: string, created_at: string) => ({
    menu_id,
    created_at,
    storage_path: "x" as string | null,
    feedback: null as string | null,
    feedback_read_at: null as string | null,
  });
  it("ドリルごとに、新しい順でまとめる", () => {
    const [a1, b, a2] = [item("a", "2026-01-01"), item("b", "2026-01-02"), item("a", "2026-01-03")];
    expect(groupByMenu([a1, b, a2])).toEqual([[a2, a1], [b]]);
  });
  it("未確認と未読を判定する。消えた動画は未確認に数えない", () => {
    const base = item("a", "2026-01-01");
    expect(isUnreviewed(base)).toBe(true);
    expect(isUnreviewed({ ...base, storage_path: null })).toBe(false);
    expect(isUnread(base)).toBe(false);
    expect(isUnread({ ...base, feedback: "よい" })).toBe(true);
    expect(isUnread({ ...base, feedback: "よい", feedback_read_at: "x" })).toBe(false);
  });
});
