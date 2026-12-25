import { describe, expect, it } from "vitest";
import { menus } from "@/data/menus";
import {
  currentAssignments,
  endDateFor,
  findOverlap,
  isValidDate,
  statusOf,
  todayInTokyo,
  validateDraft,
} from "./assignments";
import { parseAssignments } from "./storage";
import type { Assignment, AssignmentDraft } from "./types";

const base: Assignment = {
  id: "a",
  playerId: "p1",
  startDate: "2026-07-01",
  endDate: "2026-07-07",
  comment: "",
  items: [{ id: "i", menuId: "m" }],
  createdAt: "2026-07-01T00:00:00Z",
};
const draft: AssignmentDraft = {
  playerId: "p1",
  menuIds: ["m"],
  startDate: "2026-07-08",
  weeks: 1,
  comment: "",
};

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
  it("取り消した配信と他の選手の配信は表示しない", () => {
    const all = [{ ...base, canceledAt: "2026-07-01T01:00:00Z" }, { ...base, playerId: "p2" }];
    expect(currentAssignments(all, "p1", "2026-07-01")).toEqual({ active: undefined, upcoming: [] });
  });
});

describe("期間の重複", () => {
  it("終了日と開始日が同じ日なら重複、翌日なら重複しない", () => {
    expect(findOverlap([base], "p1", { startDate: "2026-07-07", endDate: "2026-07-13" })).toBe(base);
    expect(
      findOverlap([base], "p1", { startDate: "2026-07-08", endDate: "2026-07-14" }),
    ).toBeUndefined();
  });
  it("別の選手や取り消した配信とは重複しない", () => {
    expect(findOverlap([base], "p2", base)).toBeUndefined();
    expect(findOverlap([{ ...base, canceledAt: "x" }], "p1", base)).toBeUndefined();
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

describe("保存データ", () => {
  it("未保存なら空、壊れたデータならエラーにする", () => {
    expect(parseAssignments(null)).toEqual({ status: "ready", assignments: [] });
    expect(parseAssignments(JSON.stringify([base]))).toEqual({
      status: "ready",
      assignments: [base],
    });
    for (const raw of ["{", "{}", "[1]", '[{"id":"a"}]']) {
      expect(parseAssignments(raw).status).toBe("error");
    }
  });
});

it("メニューのIDは重複しない", () => {
  expect(new Set(menus.map((menu) => menu.id)).size).toBe(menus.length);
});
