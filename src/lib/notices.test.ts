import { describe, expect, it, test } from "vitest";
import { coachNotice, familyNotice, isNoticePage, parsePushSubscription } from "./notices";

const player = { id: "p", name: "見本 太郎" };
const today = "2026-12-29";

describe("通知の文面", () => {
  it("保護者には、コーチの名前と用件を知らせる", () => {
    const delivered = { kind: "delivered", startDate: today } as const;
    expect(familyNotice(delivered, "田中", player, false, today)).toEqual({
      title: "田中コーチから",
      body: "メニューの配信がありました。確認してください。",
      url: "/family?player=p",
    });
    expect(familyNotice(delivered, "田中コーチ", player, false, today).title).toBe(
      "田中コーチから",
    );
  });
  it("先の日付から始まる配信は、始まる日を知らせる", () => {
    const event = { kind: "delivered", startDate: "2027-01-03" } as const;
    expect(familyNotice(event, "田中", player, false, today).body).toContain("1月3日");
  });
  it("選手が2人以上いる家庭には、どの選手の分かも知らせる", () => {
    const { body, url } = familyNotice(
      { kind: "feedback", menuId: "m" },
      "田中",
      player,
      true,
      today,
    );
    expect(body).toBe("見本 太郎さん：練習動画に返信がありました。");
    expect(url).toBe("/family/videos/m?player=p");
  });
  it("コーチには、選手の名前を知らせる", () => {
    expect(coachNotice({ kind: "video", menuId: "m" }, player)).toMatchObject({
      title: "見本 太郎さんの練習動画が送信されました",
      url: "/coach/players/p/videos/m",
    });
  });
});

describe("通知の送り先", () => {
  const keys = { p256dh: "B".repeat(87), auth: "a".repeat(22) };
  it.each([
    "https://fcm.googleapis.com/fcm/send/abc",
    "https://web.push.apple.com/abc",
    "https://updates.push.services.mozilla.com/wpush/v2/abc",
    "https://wns2-par02p.notify.windows.com/w/?token=abc",
  ])("%s は受け付ける", (endpoint) => {
    expect(parsePushSubscription({ endpoint, keys })).toEqual({ endpoint, ...keys });
  });
  it.each([
    "http://fcm.googleapis.com/abc",
    "https://fcm.googleapis.com.example.com/abc",
    "https://fcm.googleapis.com:8443/abc",
    "https://user@fcm.googleapis.com/abc",
    "https://push.apple.com.example.com/abc",
    "https://localhost/abc",
    "https://169.254.169.254/latest",
    "abc",
  ])("%s は受け付けない", (endpoint) => {
    expect(parsePushSubscription({ endpoint, keys })).toBeNull();
  });
  it("鍵がないものは受け付けない", () => {
    expect(parsePushSubscription({ endpoint: "https://web.push.apple.com/a" })).toBeNull();
    expect(parsePushSubscription(null)).toBeNull();
  });
});

test("お知らせの行き先と同じ画面かを、選手も含めて見分ける", () => {
  expect(isNoticePage("/family?player=a", "/family", "a")).toBe(true);
  expect(isNoticePage("/family?player=a", "/family", "b")).toBe(false);
  expect(isNoticePage("/family?player=a", "/family", null)).toBe(false);
  expect(isNoticePage("/coach/players/a/messages", "/coach/players/a/messages", null)).toBe(true);
});
