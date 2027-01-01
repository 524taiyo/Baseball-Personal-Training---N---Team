import { describe, expect, it } from "vitest";
import { localizeMenu, parseTranslation } from "./menu-english";
import { parseMenu } from "./menu-form";

describe("AIの英語の下書き", () => {
  const good = { name: "Towel drill", purpose: "Stay closed", steps: ["Hold a\ntowel", "Swing"] };
  it("前後の飾りがあっても読み取り、手順は1行にする", () => {
    expect(parseTranslation("```json\n" + JSON.stringify(good) + "\n```", 2)).toEqual({
      name: "Towel drill",
      purpose: "Stay closed",
      instructions: ["Hold a towel", "Swing"],
    });
  });
  it.each([
    ["手順の数が違う", { ...good, steps: ["Swing"] }],
    ["日本語が残る", { ...good, name: "タオル drill" }],
    ["空の文がある", { ...good, purpose: " " }],
    ["文ではない", { ...good, steps: ["Swing", 1] }],
    ["手順がない", { ...good, steps: undefined }],
  ])("%sものは使わない", (_, answer) => {
    expect(parseTranslation(JSON.stringify(answer), 2)).toBeNull();
  });
  it("JSONでないものは使わない", () => {
    for (const answer of ["", "Towel drill", "{broken}", null]) {
      expect(parseTranslation(answer, 2)).toBeNull();
    }
  });
});

describe("メニューの言語", () => {
  const menu = { name: "タオル", purpose: "目的", instructions: ["振る"] };
  const english = { name_en: "Towel", purpose_en: "Purpose", instructions_en: ["Swing"] };
  it("英語を選んだ人にだけ、英語があれば英語で出す", () => {
    const both = { ...menu, ...english };
    expect(localizeMenu(both, "en")).toMatchObject({
      name: "Towel",
      purpose: "Purpose",
      instructions: ["Swing"],
    });
    expect(localizeMenu(both, "ja")).toMatchObject(menu);
    const none = { ...menu, name_en: null, purpose_en: null, instructions_en: null };
    expect(localizeMenu(none, "en")).toMatchObject(menu);
  });
});

describe("英語の入力", () => {
  const parse = (english: Record<string, string>) => {
    const form = new FormData();
    const japanese = { name: "ドリル", areas: "pitching", purpose: "目的", instructions: "投げる" };
    Object.entries({ ...japanese, ...english }).forEach(([key, value]) => form.append(key, value));
    return parseMenu(form);
  };
  it("なくてもよく、入れるなら3つともそろえる", () => {
    expect(parse({ name_en: " ", purpose_en: "" })).toMatchObject({ values: { english: null } });
    expect(Object.keys(parse({ name_en: "Drill" }).errors!)).toEqual([
      "purpose_en",
      "instructions_en",
    ]);
    expect(
      parse({ name_en: "Drill", purpose_en: "Purpose", instructions_en: "Throw\n\n Rest " }),
    ).toMatchObject({
      values: {
        english: { name: "Drill", purpose: "Purpose", instructions: ["Throw", "Rest"] },
      },
    });
  });
});
