"use client";

import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { deliverAssignment, type DeliverResult } from "@/actions/assignments";
import { TagChips, type Tag } from "@/components/choices";
import { AiSearch } from "@/components/coach/ai-search";
import { useT } from "@/components/lang-provider";
import { SegmentPlayer } from "@/components/menu/segment-player";
import { FieldError, inputClass, textareaClass } from "@/components/ui";
import { CONNECTION_FAILED } from "@/components/use-form-action";
import {
  COMMENT_MAX_LENGTH,
  endDateFor,
  formatDate,
  formatPeriod,
  isValidDate,
  type DraftErrors,
  type PreviousDraft,
} from "@/lib/assignments";
import { joinParts } from "@/lib/i18n/translate";
import { areaLabels, areaNames, countAreas, type MenuArea } from "@/lib/menu-areas";
import { searchMenus, type MenuFilter } from "@/lib/menu-search";
import type { MenuSummary } from "@/lib/queries";
import { menuSegment } from "@/lib/video";

const weekOptions = [1, 2] as const;

export function AssignForm({
  playerId,
  playerName,
  menus,
  areas,
  tags,
  issues,
  initialTagIds,
  today,
  previous,
}: {
  playerId: string;
  playerName: string;
  menus: MenuSummary[];
  /** この選手で、コーチが担当する分野 */
  areas: MenuArea[];
  tags: Tag[];
  issues: string[];
  initialTagIds: string[];
  today: string;
  /** 自分が最後に配信した内容 */
  previous: PreviousDraft | null;
}) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const [menuIds, setMenuIds] = useState<string[]>([]);
  const [filter, setFilter] = useState<MenuFilter>({ area: null, tagIds: initialTagIds });
  const [filterOpen, setFilterOpen] = useState(initialTagIds.length > 0);
  const [startDate, setStartDate] = useState(today);
  const [weeks, setWeeks] = useState<1 | 2>(1);
  const [comment, setComment] = useState("");
  const [errors, setErrors] = useState<DraftErrors>({});
  const [saveError, setSaveError] = useState("");
  const [copied, setCopied] = useState("");

  const found = searchMenus(menus, filter, menuIds);
  // どのメニューにも付いていないタグは、選んでも見つからないので出さない
  const usefulTags = tags.filter(
    ({ id }) =>
      filter.tagIds.includes(id) ||
      menus.some((menu) => menu.tags.some((tag) => tag.tag_id === id)),
  );

  function toggleTag(id: string) {
    setFilter(({ area, tagIds }) => ({
      area,
      tagIds: tagIds.includes(id) ? tagIds.filter((other) => other !== id) : [...tagIds, id],
    }));
  }

  function copyPrevious({ menuIds: old, startDate, weeks, comment }: PreviousDraft) {
    // 使わなくなったメニューと、担当を外れた分野のメニューは選べない
    const usable = old.filter((id) => menus.some((menu) => menu.id === id));
    setMenuIds(usable);
    setStartDate(startDate);
    setWeeks(weeks);
    setComment(comment);
    setFilter({ area: null, tagIds: [] });
    setErrors({});
    const left = old.length - usable.length;
    setCopied(
      t("前回の{count}件を選び、コメントも入れました。開始日は{date}です。", {
        count: usable.length,
        date: formatDate(startDate, t.lang),
      }) + (left > 0 ? t("いま選べない{left}件は除きました。", { left }) : ""),
    );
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
        <h2 className="text-lg font-bold">{t("1. メニューを選ぶ")}</h2>
        {previous && (
          <div className="space-y-2">
            <button
              type="button"
              className="btn-secondary w-full"
              onClick={() => copyPrevious(previous)}
            >
              {t("前回と同じ内容にする")}
            </button>
            <p role="status" className="text-sm text-slate-700">
              {copied ||
                t("前回：{period}・{count}件", {
                  period: formatPeriod(previous.period, t.lang),
                  count: previous.menuIds.length,
                })}
            </p>
          </div>
        )}
        <AiSearch
          issues={issues}
          onFound={(tagIds) => {
            setFilter({ area: null, tagIds });
            setFilterOpen(true);
          }}
        />
        <details
          open={filterOpen}
          onToggle={(event) => setFilterOpen(event.currentTarget.open)}
          className="card"
        >
          <summary className="flex min-h-11 cursor-pointer items-center font-bold">
            {t("タグで絞り込む")}
          </summary>
          <div className="space-y-4 pt-2">
            <TagChips
              legend={t("タグ（どれか1つでも合うもの）")}
              tags={usefulTags}
              isChecked={(id) => filter.tagIds.includes(id)}
              onToggle={toggleTag}
            />
          </div>
        </details>
        {areas.length > 1 ? (
          <fieldset>
            <legend className="sr-only">{t("分野")}</legend>
            <div className="flex overflow-hidden rounded-lg border border-slate-400 bg-white">
              {[null, ...areas].map((area) => (
                <label
                  key={area ?? "all"}
                  className="relative flex min-h-12 flex-auto cursor-pointer items-center justify-center border-l border-slate-300 px-0.5 text-xs font-bold whitespace-nowrap first:border-l-0 has-checked:bg-brand has-checked:text-white has-focus-visible:outline-3 has-focus-visible:-outline-offset-4 has-focus-visible:outline-accent min-[360px]:px-1 min-[360px]:text-[0.8125rem] sm:text-base"
                >
                  <input
                    type="radio"
                    name="filter-area"
                    checked={filter.area === area}
                    onChange={() => setFilter({ ...filter, area })}
                    className="absolute inset-0 cursor-pointer opacity-0"
                  />
                  {t(area ? areaLabels[area] : "すべて")}
                </label>
              ))}
            </div>
          </fieldset>
        ) : (
          <p className="font-bold">{t("担当の分野：{areas}", { areas: areaNames(areas, t) })}</p>
        )}
        <FieldError id="menu-error" message={errors.menuIds} />
        <p role="status" className="text-sm text-slate-700">
          {t("{count}件のメニューを表示中", { count: found.length })}
        </p>
        {found.length === 0 && (
          <div className="card space-y-3">
            <p className="font-bold">
              {menus.length === 0
                ? t("担当の分野に、使えるメニューがありません。")
                : t("条件に合うメニューがありません。")}
            </p>
            {menus.length === 0 && (
              <Link href="/coach/menus/new" className="btn-secondary">
                {t("メニューを登録する")}
              </Link>
            )}
            {menus.length > 0 && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setFilter({ area: null, tagIds: [] })}
              >
                {t("絞り込みをやめる")}
              </button>
            )}
          </div>
        )}
        <fieldset aria-describedby={errors.menuIds ? "menu-error" : undefined}>
          <legend className="sr-only">{t("練習メニュー")}</legend>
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
        <h2 className="text-lg font-bold">{t("2. 期間を決める")}</h2>
        <div>
          <label htmlFor="start-date" className="font-bold">
            {t("開始日")}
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
          <legend className="font-bold">{t("長さ")}</legend>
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
                {t(`${option}週間`)}
              </label>
            ))}
          </div>
        </fieldset>
        {isValidDate(startDate) && (
          <p>
            {t("配信期間：")}
            <strong>
              {formatPeriod(
                { start_date: startDate, end_date: endDateFor(startDate, weeks) },
                t.lang,
              )}
            </strong>
          </p>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold">
          <label htmlFor="comment">{t("3. コメントを書く（任意）")}</label>
        </h2>
        <p id="comment-hint" className="text-sm text-slate-600">
          {t(`保護者と選手に表示されます。${COMMENT_MAX_LENGTH}文字まで。`)}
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
            {t(saveError)}
          </p>
        )}
        {menuIds.length > 0 && (
          <p className="text-sm text-slate-700">
            {joinParts(
              countAreas(menus.filter(({ id }) => menuIds.includes(id))).map(({ area, count }) =>
                t("{area}{count}", { area: t(areaLabels[area]), count }),
              ),
              t,
            )}
          </p>
        )}
        <div className="flex items-center gap-4">
          <p role="status" className="shrink-0 text-sm font-bold">
            <span className="digits text-3xl text-brand">{menuIds.length}</span>
            {t("件を選択中")}
          </p>
          <button type="submit" className="btn-primary min-w-0 flex-1" disabled={pending}>
            {pending ? t("配信中…") : t("{name}さんに配信する", { name: playerName })}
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
  const t = useT();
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
            {joinParts([areaNames(menu.areas, t), ...tagNames], t)}
          </span>
        </span>
      </label>
      <details className="pl-8">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold text-brand">
          {t(segment ? "目的とやり方・動画を見る" : "目的とやり方を見る")}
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
