import { expect, test } from "vitest";
import { listContacts, validateMessage } from "./messages";

test("空の連絡と長すぎる連絡は送れない", () => {
  expect(validateMessage(" \n ")).toBeDefined();
  expect(validateMessage("あ".repeat(1001))).toBeDefined();
  expect(validateMessage("あ".repeat(1000))).toBeUndefined();
});

test("連絡先は、担当コーチ全員と、連絡が残る以前のコーチ。未読を上に出す", () => {
  const contacts = listContacts(
    [
      { coach_id: "a", profile: { display_name: "田中" } },
      { coach_id: "b", profile: { display_name: "鈴木" } },
    ],
    [
      { coach_id: "b", coach_name: "鈴木", unread_from_coach: 2 },
      { coach_id: "c", coach_name: null, unread_from_coach: 0 },
    ],
  );
  expect(contacts).toEqual([
    { id: "b", name: "鈴木", unread: 2, former: false },
    { id: "a", name: "田中", unread: 0, former: false },
    { id: "c", name: "以前の担当コーチ", unread: 0, former: true },
  ]);
});
