import { describe, expect, it } from "vitest";
import { formatTakenOn, stripJpegMetadata, validatePhoto, validateTakenOn } from "./photos";

const bytes = (...values: (number | string)[]) =>
  new Uint8Array(values.flatMap((v) => (typeof v === "string" ? [...Buffer.from(v)] : [v])));
const segment = (marker: number, body: string) => [0xff, marker, 0, body.length + 2, body];
const START = [0xff, 0xd8];
const IMAGE = [...segment(0xdb, "table"), ...segment(0xda, "scan"), 1, 0xff, 0, 2, 0xff, 0xd9];

describe("写真の付加情報", () => {
  it("撮影場所などを消し、画像はそのまま残す", () => {
    const input = bytes(
      ...START,
      ...segment(0xe0, "JFIF"),
      ...segment(0xe1, "Exif GPS"),
      ...segment(0xed, "Photoshop"),
      ...segment(0xfe, "comment"),
      ...IMAGE,
      "trailing GPS",
    );
    expect(stripJpegMetadata(input)).toEqual(bytes(...START, ...segment(0xe0, "JFIF"), ...IMAGE));
  });
  it("JPEGでないものと壊れたものを断る", () => {
    expect(stripJpegMetadata(bytes("PNG file"))).toBeNull();
    expect(stripJpegMetadata(bytes())).toBeNull();
    expect(stripJpegMetadata(bytes(...START, 0xff, 0xdb, 0xff, 0xff, "short"))).toBeNull();
    expect(stripJpegMetadata(bytes(...START, ...segment(0xda, "scan"), 1, 2))).toBeNull();
    expect(
      stripJpegMetadata(bytes(...START, ...segment(0xda, "s"), 1, ...segment(0xe1, "GPS"), 0xff, 0xd9)),
    ).toBeNull();
  });
});

describe("写真の入力", () => {
  it("写真以外と大きすぎるものを断る", () => {
    const photo = { name: "a.jpg", type: "image/jpeg", size: 100 };
    expect(validatePhoto(photo)).toBeNull();
    expect(validatePhoto({ ...photo, name: "a.HEIC", type: "" })).toBeNull();
    expect(validatePhoto({ ...photo, type: "video/mp4" })).toContain("写真ではない");
    expect(validatePhoto({ ...photo, size: 21 * 1024 * 1024 })).toContain("20MB");
    expect(validatePhoto({ ...photo, size: 0 })).not.toBeNull();
  });
  it("撮影日は今日まで", () => {
    expect(validateTakenOn("2026-01-10", "2026-01-10")).toBeNull();
    for (const value of ["2026-01-11", "", "1999-12-31", "2026-02-30"]) {
      expect(validateTakenOn(value, "2026-01-10")).not.toBeNull();
    }
    expect(formatTakenOn("2026-01-05")).toBe("2026年1月5日");
  });
});
