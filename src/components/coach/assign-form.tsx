"use client";

import { unstable_rethrow } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { deliverAssignment, type DeliverResult } from "@/actions/assignments";
import { optionClass, TagChips, type Tag } from "@/components/choices";
import { AiSearch } from "@/components/coach/ai-search";
import { SegmentPlayer } from "@/components/menu/segment-player";
import { FieldError, inputClass, textareaClass } from "@/components/ui";
import { CONNECTION_FAILED } from "@/components/use-form-action";
import {
  COMMENT_MAX_LENGTH,
  endDateFor,
  formatPeriod,
  isValidDate,
  type DraftErrors,
} from "@/lib/assignments";
import { searchMenus, type MenuFilter } from "@/lib/menu-search";
import { categoryLabels } from "@/lib/player-form";
import type { MenuSummary } from "@/lib/queries";
import { menuSegment } from "@/lib/video";

const categories = [null, "technical", "physical"] as const;
const weekOptions = [1, 2] as const;

export function AssignForm({
  playerId,
  playerName,
  menus,
  tags,
  issues,
  initialTagIds,
  today,
}: {
  playerId: string;
  playerName: string;
  menus: MenuSummary[];
  tags: Tag[];
  issues: string[];
  initialTagIds: string[];
  today: string;
}) {
  const [pending, startTransition] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const [menuIds, setMenuIds] = useState<string[]>([]);
  const [filter, setFilter] = useState<MenuFilter>({ category: null, tagIds: initialTagIds });
  const [filterOpen, setFilterOpen] = useState(initialTagIds.length > 0);
  const [startDate, setStartDate] = useState(today);
  const [weeks, setWeeks] = useState<1 | 2>(1);
  const [comment, setComment] = useState("");
  const [errors, setErrors] = useState<DraftErrors>({});
  const [saveError, setSaveError] = useState("");

  const found = searchMenus(menus, filter, menuIds);
  // どのメニューにも付いていないタグは、選んでも見つからないので出さない
  const usefulTags = tags.filter(
    ({ id }) =>
      filter.tagIds.includes(id) ||
      menus.some((menu) => menu.tags.some((tag) => tag.tag_id === id)),
  );

  function toggleTag(id: string) {
    setFilter(({ category, tagIds }) => ({
      category,
      tagIds: tagIds.includes(id) ? tagIds.filter((other) => other !== id) : [...tagIds, id],
    }));
  }

  function toggleMenu(id: string) {
    setMenuIds((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));
    setErrors((current) => ({ ...current, menuIds: undefined }));
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    startTransition(async () => {
      const result = await deliverAssignment(playerId, {
        menuIds,
        startDate,
        weeks,
        comment,
      }).catch((error: unknown): DeliverResult => {
        unstable_rethrow(error);
        return { message: CONNECTION_FAILED };
      });
      const problems = result.errors ?? {};
      setErrors(problems);
      setSaveError(result.message ?? "");
      const field = (["menuIds", "startDate", "comment"] as const).find((key) => problems[key]);
      if (field) form.current?.querySelector<HTMLElement>(`[data-field="${field}"]`)?.focus();
    });
  }

  return (
    <form
      ref={form}
      onSubmit={handleSubmit}
      noValidate
      className="space-y-8 [&_:focus]:scroll-mb-32"
    >
      <section className="space-y-4">
        <h2 className="text-lg font-bold">1. メニューを選ぶ</h2>
        <AiSearch
          issues={issues}
          onFound={(tagIds) => {
            setFilter({ category: null, tagIds });
            setFilterOpen(true);
          }}
        />
        <details
          open={filterOpen}
          onToggle={(event) => setFilterOpen(event.currentTarget.open)}
          className="card"
        >
          <summary className="flex min-h-11 cursor-pointer items-center font-bold">
            メニューを絞り込む
          </summary>
          <div className="space-y-4 pt-2">
            <fieldset>
              <legend className="font-bold">分類</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {categories.map((category) => (
                  <label key={category ?? "all"} className={optionClass}>
                    <input
                      type="radio"
                      name="filter-category"
                      checked={filter.category === category}
                      onChange={() => setFilter({ ...filter, category })}
                      className="size-5 accent-brand"
                    />
                    {category ? categoryLabels[category] : "すべて"}
                  </label>
                ))}
              </div>
            </fieldset>
            <TagChips
              legend="タグ（どれか1つでも合うもの）"
              tags={usefulTags}
              isChecked={(id) => filter.tagIds.includes(id)}
              onToggle={toggleTag}
            />
          </div>
        </details>
        <FieldError id="menu-error" message={errors.menuIds} />
        <p role="status" className="text-sm text-slate-700">
          {found.length}件のメニューを表示中
        </p>
        {found.length === 0 && (
          <div className="card space-y-3">
            <p className="font-bold">
              {menus.length === 0
                ? "使えるメニューがありません。管理者に登録を依頼してください。"
                : "条件に合うメニューがありません。"}
            </p>
            {menus.length > 0 && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setFilter({ category: null, tagIds: [] })}
              >
                絞り込みをやめる
              </button>
            )}
          </div>
        )}
        <fieldset aria-describedby={errors.menuIds ? "menu-error" : undefined}>
          <legend className="sr-only">練習メニュー</legend>
          <ul className="space-y-2">
            {found.map((menu) => (
              <MenuChoice
                key={menu.id}
                menu={menu}
                tagNames={tags
                  .filter(({ id }) => menu.tags.some((tag) => tag.tag_id === id))
                  .map(({ name }) => name)}
                checked={menuIds.includes(menu.id)}
                onToggle={() => toggleMenu(menu.id)}
              />
            ))}
          </ul>
        </fieldset>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-bold">2. 期間を決める</h2>
        <div>
          <label htmlFor="start-date" className="font-bold">
            開始日
          </label>
          <input
            id="start-date"
            type="date"
            min={today}
            value={startDate}
            data-field="startDate"
            aria-invalid={Boolean(errors.startDate)}
            aria-describedby={errors.startDate ? "date-error" : undefined}
            onChange={(event) => {
              setStartDate(event.target.value);
              setErrors((current) => ({ ...current, startDate: undefined }));
            }}
            className={inputClass}
          />
          <FieldError id="date-error" message={errors.startDate} />
        </div>
        <fieldset>
          <legend className="font-bold">長さ</legend>
          <div className="mt-2 grid grid-cols-2 gap-3">
            {weekOptions.map((option) => (
              <label
                key={option}
                className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-400 bg-white font-bold has-checked:border-brand has-checked:bg-brand-soft"
              >
                <input
                  type="radio"
                  name="weeks"
                  checked={weeks === option}
                  onChange={() => {
                    setWeeks(option);
                    setErrors((current) => ({ ...current, startDate: undefined }));
                  }}
                  className="size-5 accent-brand"
                />
                {option}週間
              </label>
            ))}
          </div>
        </fieldset>
        {isValidDate(startDate) && (
          <p>
            配信期間：
            <strong>
              {formatPeriod({ start_date: startDate, end_date: endDateFor(startDate, weeks) })}
            </strong>
          </p>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold">
          <label htmlFor="comment">3. コメントを書く（任意）</label>
        </h2>
        <p id="comment-hint" className="text-sm text-slate-600">
          保護者と選手に表示されます。{COMMENT_MAX_LENGTH}文字まで。
        </p>
        <textarea
          id="comment"
          rows={4}
          value={comment}
          data-field="comment"
          aria-invalid={Boolean(errors.comment)}
          aria-describedby={errors.comment ? "comment-hint comment-error" : "comment-hint"}
          onChange={(event) => {
            setComment(event.target.value);
            setErrors((current) => ({ ...current, comment: undefined }));
          }}
          className={textareaClass}
        />
        <FieldError id="comment-error" message={errors.comment} />
      </section>

      <div className="sticky bottom-0 z-10 -mx-4 space-y-2 border-t border-slate-300 bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {saveError && (
          <p role="alert" className="font-bold text-red-700">
            {saveError}
          </p>
        )}
        <div className="flex items-center gap-4">
          <p role="status" className="shrink-0 text-sm font-bold">
            <span className="digits text-3xl text-brand">{menuIds.length}</span>件を選択中
          </p>
          <button type="submit" className="btn-primary min-w-0 flex-1" disabled={pending}>
            {pending ? "配信中…" : `${playerName}さんに配信する`}
          </button>
        </div>
      </div>
    </form>
  );
}

function MenuChoice({
  menu,
  tagNames,
  checked,
  onToggle,
}: {
  menu: MenuSummary;
  tagNames: string[];
  checked: boolean;
  onToggle: () => void;
}) {
  const segment = menuSegment(menu);
  return (
    <li className="card has-checked:border-brand has-checked:bg-brand-soft">
      <label className="flex cursor-pointer gap-3">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          data-field="menuIds"
          className="mt-0.5 size-5 shrink-0 accent-brand"
        />
        <span>
          <span className="block font-bold">{menu.name}</span>
          <span className="mt-1 block text-sm text-slate-600">
            {[categoryLabels[menu.category], ...tagNames].join("・")}
          </span>
        </span>
      </label>
      <details className="pl-8">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold text-brand">
          目的とやり方{segment && "・動画"}を見る
        </summary>
        <div className="space-y-3">
          <p>{menu.purpose}</p>
          <ol className="list-decimal space-y-1 pl-5">
            {menu.instructions.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
          {segment && <SegmentPlayer segment={segment} title={menu.name} />}
        </div>
      </details>
    </li>
  );
}
