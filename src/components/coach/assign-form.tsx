"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { StoreGate } from "@/components/store-gate";
import { categoryLabels, menus } from "@/data/menus";
import {
  COMMENT_MAX_LENGTH,
  endDateFor,
  formatPeriod,
  isValidDate,
  type DraftErrors,
} from "@/lib/assignments";
import { createAssignment } from "@/lib/storage";
import type { MenuCategory, Player } from "@/lib/types";

const categories: MenuCategory[] = ["technical", "physical"];
const weekOptions = [1, 2] as const;

export function AssignForm({ player }: { player: Player }) {
  return <StoreGate>{(_, today) => <Form player={player} today={today} />}</StoreGate>;
}

function Form({ player, today }: { player: Player; today: string }) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [menuIds, setMenuIds] = useState<string[]>([]);
  const [startDate, setStartDate] = useState(today);
  const [weeks, setWeeks] = useState<1 | 2>(1);
  const [comment, setComment] = useState("");
  const [errors, setErrors] = useState<DraftErrors>({});
  const [saveError, setSaveError] = useState("");

  function toggleMenu(id: string) {
    setMenuIds((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));
    setErrors((current) => ({ ...current, menuIds: undefined }));
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const result = createAssignment({ playerId: player.id, menuIds, startDate, weeks, comment });
    if (result.ok) {
      router.push(`/coach/players/${player.id}?delivered=1`);
      return;
    }
    setErrors(result.errors);
    setSaveError(result.message ?? "");
    const field = (["menuIds", "startDate", "comment"] as const).find((key) => result.errors[key]);
    if (field) form.current?.querySelector<HTMLElement>(`[data-field="${field}"]`)?.focus();
  }

  return (
    <form ref={form} onSubmit={handleSubmit} noValidate className="space-y-8">
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold">1. メニューを選ぶ</h2>
          <p role="status" className="font-bold text-brand">
            {menuIds.length}件を選択中
          </p>
        </div>
        <FieldError id="menu-error" message={errors.menuIds} />
        {categories.map((category, categoryIndex) => (
          <fieldset
            key={category}
            aria-describedby={errors.menuIds ? "menu-error" : undefined}
            className="space-y-2"
          >
            <legend className="mb-2 font-bold text-slate-700">{categoryLabels[category]}</legend>
            {menus
              .filter((menu) => menu.category === category)
              .map((menu, menuIndex) => (
                <label
                  key={menu.id}
                  className="card flex cursor-pointer gap-3 hover:border-brand has-checked:border-brand has-checked:bg-brand-soft"
                >
                  <input
                    type="checkbox"
                    checked={menuIds.includes(menu.id)}
                    onChange={() => toggleMenu(menu.id)}
                    data-field={categoryIndex === 0 && menuIndex === 0 ? "menuIds" : undefined}
                    className="mt-0.5 size-5 shrink-0 accent-brand"
                  />
                  <span>
                    <span className="block font-bold">{menu.name}</span>
                    <span className="mt-1 block text-sm text-slate-700">{menu.purpose}</span>
                  </span>
                </label>
              ))}
          </fieldset>
        ))}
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
            className="mt-2 block min-h-12 w-full rounded-lg border border-slate-400 bg-white px-3 text-base"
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
            <strong>{formatPeriod({ startDate, endDate: endDateFor(startDate, weeks) })}</strong>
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
          className="block w-full rounded-lg border border-slate-400 bg-white p-3 text-base"
        />
        <FieldError id="comment-error" message={errors.comment} />
      </section>

      {saveError && (
        <p role="alert" className="font-bold text-red-700">
          {saveError}
        </p>
      )}
      <button type="submit" className="btn-primary w-full">
        {player.name}さんに配信する
      </button>
    </form>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-2 font-bold text-red-700">
      {message}
    </p>
  );
}
