import { describe, expect, it } from "vitest";
import { buildMessages, maskNames, parseTagIds } from "./ai-search";

describe("名前を伏せる", () => {
  const names = ["小西太陽", "山田 花子", "コニシタカシ", "test"];
  it.each([
    ["小西太陽は体が開く", "選手は体が開く"],
    ["小西 太陽は体が開く", "選手は体が開く"],
    ["小西は体が開く", "選手は体が開く"],
    ["太陽の軸足が弱い", "選手の軸足が弱い"],
    ["花子は球速を上げたい", "選手は球速を上げたい"],
    ["山田　花子は球速を上げたい", "選手は球速を上げたい"],
    ["コニシタカシの肩", "選手の肩"],
    ["TESTの肩", "選手の肩"],
    ["ｺﾆｼﾀｶｼの肩", "選手の肩"],
  ])("%s", (text, expected) => expect(maskNames(text, names)).toBe(expected));

  it("登録のない愛称も、くん・ちゃんが付いていれば伏せる", () => {
    expect(maskNames("たっくんは体が開く", [])).not.toContain("たっ");
    expect(maskNames("ケンちゃん、軸足が弱い", [])).toBe("選手、軸足が弱い");
  });
  it("名前がなければ変えず、記号を含む名前でも失敗しない", () => {
    const text = "リリースで体が開き、軸足に体重が乗らない";
    expect(maskNames(text, [...names, "a.*(b", ""])).toBe(text);
  });
});

describe("AIの答え", () => {
  const tags = [
    { id: "a", name: "体の開き" },
    { id: "b", name: "軸足" },
  ];
  it("一覧にあるタグだけを使う", () => {
    expect(parseTagIds('{"tags":[2]}', tags)).toEqual(["b"]);
    expect(parseTagIds('```json\n{"tags": [1, 2, 2, 99, 0, "1"]}\n```', tags)).toEqual(["a", "b"]);
    expect(parseTagIds('{"tags":[]}', tags)).toEqual([]);
  });
  it("読み取れない答えは null にする", () => {
    for (const answer of ["", "体の開きです", "{}", '{"tags":"1"}', "{壊れた}", null, undefined]) {
      expect(parseTagIds(answer, tags)).toBeNull();
    }
  });
  it("送るのはタグ名と課題の文章だけ", () => {
    const sent = JSON.stringify(buildMessages("体が開く", tags));
    expect(sent).toContain("1. 体の開き");
    expect(sent).toContain("課題：体が開く");
  });
});
