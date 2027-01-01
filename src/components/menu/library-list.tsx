"use client";

import Link from "next/link";
import { useState } from "react";
import { inputClass } from "@/components/ui";
import {
  filterLibrary,
  NO_FILTER,
  type LibraryFilter,
  type LibraryItem,
} from "@/lib/library-filter";
import { AREAS, areaLabels, areaNames } from "@/lib/menu-areas";
import { providerLabels } from "@/lib/video";

// 1件を開いて一覧へ戻ったときに、選んだ条件を残す。読み込み直すと消える
const remembered = new Map<string, LibraryFilter>();

function Pulldown({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: [value: string, label: string][];
  onChange: (value: string) => void;
}) {
  return (
    <label className="block text-sm font-bold">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`${inputClass} mt-1! px-2! font-normal ${value ? "border-brand! bg-brand-soft!" : ""}`}
      >
        <option value="">すべて</option>
        {options.map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

/** メニューと見本の動画の一覧。上の検索とプルダウンで絞り込む */
export function LibraryList({
  kind,
  items,
  tags,
  byOwner,
}: {
  kind: "メニュー" | "動画";
  items: LibraryItem[];
  /** 渡すと、タグでも絞り込める */
  tags?: { id: string; name: string }[];
  /** だれが追加したかでも絞り込める */
  byOwner: boolean;
}) {
  const [filter, setFilter] = useState(() => remembered.get(kind) ?? NO_FILTER);
  const change = (next: LibraryFilter) => {
    remembered.set(kind, next);
    setFilter(next);
  };
  const set = (part: Partial<LibraryFilter>) => change({ ...filter, ...part });

  const found = filterLibrary(items, filter);
  const filtering = Object.values(filter).some(Boolean);
  // 1件も出ない選択肢は並べない
  const usedTags = tags?.filter(({ id }) => items.some(({ tagIds }) => tagIds?.includes(id)));
  const areas = AREAS.filter((area) => items.some((item) => item.areas.includes(area)));
  const providers = Object.entries(providerLabels).filter(([id]) =>
    items.some(({ provider }) => provider === id),
  );

  return (
    <div className="space-y-3">
      <div role="search" aria-label={`${kind}の絞り込み`} className="card">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <label className={`block text-sm font-bold ${byOwner ? "" : "col-span-2"}`}>
            言葉で探す
            <input
              type="search"
              value={filter.text}
              onChange={(event) => set({ text: event.target.value })}
              placeholder={kind === "動画" ? "例：ゴロ捕球" : "例：股関節"}
              className={`${inputClass} mt-1! px-2! font-normal`}
            />
          </label>
          {byOwner && (
            <Pulldown
              label="追加した人"
              value={filter.owner}
              options={[
                ["mine", "自分"],
                ["others", "ほかの人"],
              ]}
              onChange={(owner) => set({ owner: owner as LibraryFilter["owner"] })}
            />
          )}
          <Pulldown
            label="分野"
            value={filter.area}
            options={areas.map((area) => [area, areaLabels[area]])}
            onChange={(area) => set({ area: area as LibraryFilter["area"] })}
          />
          {usedTags && (
            <Pulldown
              label="タグ"
              value={filter.tagId}
              options={usedTags.map(({ id, name }) => [id, name])}
              onChange={(tagId) => set({ tagId })}
            />
          )}
          {kind === "動画" && (
            <Pulldown
              label="動画のサイト"
              value={filter.provider}
              options={providers}
              onChange={(provider) => set({ provider })}
            />
          )}
        </div>
      </div>

      <div className="flex min-h-11 items-center justify-between gap-3">
        <p role="status" className="font-bold">
          {filtering ? `${items.length}件中 ${found.length}件を表示` : `全${items.length}件`}
        </p>
        {filtering && (
          <button
            type="button"
            onClick={() => change(NO_FILTER)}
            className="min-h-11 cursor-pointer px-2 text-sm font-bold text-brand underline"
          >
            絞り込みをやめる
          </button>
        )}
      </div>

      {found.length === 0 ? (
        <p className="card font-bold">条件に合う{kind}がありません。</p>
      ) : (
        <LibraryRows items={found} label={`${kind}の一覧`} showMine={byOwner} />
      )}
    </div>
  );
}

export function LibraryRows({
  items,
  label,
  showMine,
}: {
  items: LibraryItem[];
  label: string;
  showMine: boolean;
}) {
  return (
    <ul aria-label={label} className="list-card">
      {items.map(({ id, href, name, areas, lines, mine }) => (
        <li key={id}>
          <Link
            href={href}
            className="flex min-h-16 items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50"
          >
            <span className="min-w-0">
              <span className="block text-sm font-bold text-brand">
                {areaNames(areas) || "ドリルなし"}
                {showMine && mine && <span className="text-slate-600">・自分が追加</span>}
              </span>
              <span className="block text-lg leading-snug font-bold">{name}</span>
              {lines.map((line) => (
                <span key={line} className="mt-0.5 block truncate text-sm text-slate-700">
                  {line}
                </span>
              ))}
            </span>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-5 shrink-0 fill-none stroke-slate-500"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m9 5 7 7-7 7" />
            </svg>
          </Link>
        </li>
      ))}
    </ul>
  );
}
