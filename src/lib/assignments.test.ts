import { describe, expect, it } from "vitest";
import {
  endDateFor,
  findOverlap,
  groupAssignments,
  isValidDate,
  previousDraft,
  statusOf,
  todayInTokyo,
  validateDraft,
  type AssignmentDraft,
} from "./assignments";

const base = { start_date: "2026-07-01", end_date: "2026-07-07", canceled_at: null };
const draft: AssignmentDraft = { menuIds: ["m"], startDate: "2026-07-08", weeks: 1, comment: "" };

describe("日付", () => {
  it("日本時間の0時で日付が変わる", () => {
    expect(todayInTokyo(new Date("2026-06-30T14:59:59Z"))).toBe("2026-06-30");
    expect(todayInTokyo(new Date("2026-06-30T15:00:00Z"))).toBe("2026-07-01");
  });
  it("開始日を1日目として終了日を計算する", () => {
    expect(endDateFor("2026-07-01", 1)).toBe("2026-07-07");
    expect(endDateFor("2026-12-25", 2)).toBe("2027-01-07");
    expect(endDateFor("2028-02-25", 1)).toBe("2028-03-02");
  });
  it("存在しない日付を拒否する", () => {
    expect(isValidDate("2026-02-30")).toBe(false);
    expect(isValidDate("")).toBe(false);
    expect(isValidDate("2028-02-29")).toBe(true);
  });
});

describe("配信状態", () => {
  it.each([
    ["2026-06-30", "upcoming"],
    ["2026-07-01", "active"],
    ["2026-07-07", "active"],
    ["2026-07-08", "ended"],
  ])("%s は %s", (today, expected) => {
    expect(statusOf(base, today)).toBe(expected);
  });
  it("取り消した配信は期間中でも過去に入り、過去は新しい順に並ぶ", () => {
    const canceled = { ...base, canceled_at: "2026-07-01T01:00:00Z" };
    const older = { ...base, start_date: "2026-06-01", end_date: "2026-06-07" };
    const next = { ...base, start_date: "2026-07-08", end_date: "2026-07-14" };
    const later = { ...base, start_date: "2026-08-01", end_date: "2026-08-07" };
    expect(groupAssignments([later, older, canceled, next], "2026-07-01")).toEqual({
      active: [],
      upcoming: [next, later],
      past: [canceled, older],
    });
  });
  it("複数のコーチの配信中は、終わりが近い順に並ぶ", () => {
    const longer = { ...base, end_date: "2026-07-14" };
    expect(groupAssignments([longer, base], "2026-07-02").active).toEqual([base, longer]);
  });
});

describe("期間の重複", () => {
  it("終了日と開始日が同じ日なら重複、翌日なら重複しない", () => {
    expect(findOverlap([base], { start_date: "2026-07-07", end_date: "2026-07-13" })).toBe(base);
    expect(
      findOverlap([base], { start_date: "2026-07-08", end_date: "2026-07-14" }),
    ).toBeUndefined();
  });
  it("取り消した配信とは重複しない", () => {
    expect(findOverlap([{ ...base, canceled_at: "x" }], base)).toBeUndefined();
  });
});

describe("入力の検証", () => {
  it("正しい入力ではエラーがない", () => {
    expect(validateDraft(draft, [base], "2026-07-01")).toEqual({});
  });
  it("メニュー未選択・過去の日付・長すぎるコメントを拒否する", () => {
    const errors = validateDraft(
      { ...draft, menuIds: [], startDate: "2026-06-30", comment: "あ".repeat(501) },
      [],
      "2026-07-01",
    );
    expect(Object.keys(errors).sort()).toEqual(["comment", "menuIds", "startDate"]);
  });
  it("重複する配信の期間を知らせる", () => {
    const errors = validateDraft({ ...draft, startDate: "2026-07-05" }, [base], "2026-07-01");
    expect(errors.startDate).toContain("7月1日");
  });
});

describe("前回と同じ内容", () => {
  const row = (start_date: string, end_date: string, rest = {}) => ({
    start_date,
    end_date,
    canceled_at: null,
    coach_id: "c",
    comment: start_date,
    items: [{ menu: { id: "m" } }],
    ...rest,
  });

  it("自分の最後の配信を使い、取り消した分とほかのコーチの分は使わない", () => {
    const draft = previousDraft(
      [
        row("2026-07-01", "2026-07-14"),
        row("2026-06-01", "2026-06-07"),
        row("2026-08-01", "2026-08-07", { canceled_at: "2026-07-02" }),
        row("2026-08-01", "2026-08-07", { coach_id: "other" }),
      ],
      "c",
      "2026-07-10",
    );
    expect(draft).toMatchObject({ comment: "2026-07-01", weeks: 2, startDate: "2026-07-15" });
    expect(draft!.menuIds).toEqual(["m"]);
  });

  it("前回が終わっていれば、今日から始める", () => {
    const past = [row("2026-06-01", "2026-06-07")];
    expect(previousDraft(past, "c", "2026-07-10")).toMatchObject({
      weeks: 1,
      startDate: "2026-07-10",
    });
    expect(previousDraft(past, "other", "2026-07-10")).toBeNull();
  });
});
