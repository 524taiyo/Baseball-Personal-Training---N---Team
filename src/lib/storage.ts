"use client";

import { useSyncExternalStore } from "react";
import { endDateFor, todayInTokyo, validateDraft, type DraftErrors } from "./assignments";
import type { Assignment, AssignmentDraft } from "./types";

// 配信データの読み書きはこのファイルに集約する。Phase 2 で Supabase に差し替える。

export const STORAGE_KEY = "baseball-training/assignments/v1";

export type AssignmentStore =
  | { status: "loading" }
  | { status: "error"; reason: "unavailable" | "broken" }
  | { status: "ready"; assignments: Assignment[] };

const LOADING: AssignmentStore = { status: "loading" };
const UNAVAILABLE: AssignmentStore = { status: "error", reason: "unavailable" };
const BROKEN: AssignmentStore = { status: "error", reason: "broken" };
const SAVE_FAILED =
  "保存できませんでした。ブラウザの空き容量やプライベートモードの設定を確認して、もう一度お試しください。";

function isAssignment(value: unknown): value is Assignment {
  if (typeof value !== "object" || value === null) return false;
  const a = value as Record<string, unknown>;
  return (
    ["id", "playerId", "startDate", "endDate", "comment", "createdAt"].every(
      (key) => typeof a[key] === "string",
    ) &&
    (a.canceledAt === undefined || typeof a.canceledAt === "string") &&
    Array.isArray(a.items) &&
    a.items.every(
      (item: unknown) =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as Record<string, unknown>).id === "string" &&
        typeof (item as Record<string, unknown>).menuId === "string",
    )
  );
}

export function parseAssignments(raw: string | null): AssignmentStore {
  if (raw === null) return { status: "ready", assignments: [] };
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) && value.every(isAssignment)
      ? { status: "ready", assignments: value }
      : BROKEN;
  } catch {
    return BROKEN;
  }
}

// useSyncExternalStore には、内容が同じ間は同じオブジェクトを返す必要がある
let cache: { raw: string | null; store: AssignmentStore } | undefined;

function readStore(): AssignmentStore {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return UNAVAILABLE;
  }
  if (!cache || cache.raw !== raw) cache = { raw, store: parseAssignments(raw) };
  return cache.store;
}

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  // 別のタブでの変更も反映する
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function save(assignments: Assignment[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(assignments));
  } catch {
    return false;
  }
  listeners.forEach((listener) => listener());
  return true;
}

export function useAssignments(): AssignmentStore {
  return useSyncExternalStore(subscribe, readStore, () => LOADING);
}

// http の LAN アドレスでは crypto.randomUUID が使えないため getRandomValues を使う
function newId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

export type SaveResult = { ok: true } | { ok: false; errors: DraftErrors; message?: string };

export function createAssignment(draft: AssignmentDraft): SaveResult {
  const store = readStore();
  if (store.status !== "ready") return { ok: false, errors: {}, message: SAVE_FAILED };

  const errors = validateDraft(draft, store.assignments, todayInTokyo());
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const assignment: Assignment = {
    id: newId(),
    playerId: draft.playerId,
    startDate: draft.startDate,
    endDate: endDateFor(draft.startDate, draft.weeks),
    comment: draft.comment.trim(),
    items: draft.menuIds.map((menuId) => ({ id: newId(), menuId })),
    createdAt: new Date().toISOString(),
  };
  return save([...store.assignments, assignment])
    ? { ok: true }
    : { ok: false, errors: {}, message: SAVE_FAILED };
}

export function cancelAssignment(id: string): boolean {
  const store = readStore();
  if (store.status !== "ready") return false;
  return save(
    store.assignments.map((assignment) =>
      assignment.id === id
        ? { ...assignment, canceledAt: new Date().toISOString() }
        : assignment,
    ),
  );
}

export function resetAssignments(): boolean {
  return save([]);
}
