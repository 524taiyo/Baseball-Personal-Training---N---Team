"use client";

import Link from "next/link";
import { useState } from "react";
import type { MenuState } from "@/actions/menus";
import { TextField } from "@/components/account/fields";
import { OptionGroup, TagChips, type Tag } from "@/components/choices";
import { useT } from "@/components/lang-provider";
import { MenuEnglishFields } from "@/components/menu/menu-english-fields";
import { SegmentPlayer } from "@/components/menu/segment-player";
import { FieldError, inputClass, textareaClass } from "@/components/ui";
import { useFormAction } from "@/components/use-form-action";
import { areaLabels } from "@/lib/menu-areas";
import { parseSegmentTimes } from "@/lib/menu-form";
import type { MenuSummary } from "@/lib/queries";
import { formatTime, providerLabels, type VideoProvider } from "@/lib/video";

export function MenuForm({
  action,
  initial,
  initialVideoId = "",
  tags,
  videos,
  submitLabel,
  cancelHref,
}: {
  action: (state: MenuState, form: FormData) => Promise<MenuState>;
  initial?: MenuSummary;
  initialVideoId?: string;
  tags: Tag[];
  videos: { id: string; title: string; provider: VideoProvider; external_id: string }[];
  submitLabel: string;
  cancelHref: string;
}) {
  const t = useT();
  const { state, pending, onSubmit, failed, formRef } = useFormAction(action, {} as MenuState);
  const [videoId, setVideoId] = useState(initial?.video?.id ?? initialVideoId);
  const [startText, setStartText] = useState(toText(initial?.start_seconds));
  const [endText, setEndText] = useState(toText(initial?.end_seconds));
  const [drafting, setDrafting] = useState(false);
  const errors = state.errors ?? {};

  const video = videos.find(({ id }) => id === videoId);
  // InstagramとXは時間を指定して再生できないので、時間は案内にだけ使う
  const guideOnly = video !== undefined && video.provider !== "youtube";
  const { time, errors: timeErrors } = parseSegmentTimes(startText, endText, guideOnly);
  const segment = video && !timeErrors.start && !timeErrors.end ? { ...video, time } : null;

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-6">
      <TextField
        name="name"
        label="メニュー名"
        autoComplete="off"
        defaultValue={initial?.name}
        error={errors.name}
      />
      <OptionGroup
        name="areas"
        legend="分野（複数選べます）"
        labels={areaLabels}
        initial={initial?.areas}
        multiple
        error={errors.areas}
      />
      <div>
        <label htmlFor="purpose" className="font-bold">
          {t("目的")}
        </label>
        <p id="purpose-hint" className="text-sm text-slate-600">
          {t("「何のための練習？」として、選手に表示されます。")}
        </p>
        <textarea
          id="purpose"
          name="purpose"
          rows={2}
          defaultValue={initial?.purpose}
          aria-invalid={Boolean(errors.purpose)}
          aria-describedby="purpose-hint purpose-error"
          className={textareaClass}
        />
        <FieldError id="purpose-error" message={errors.purpose} />
      </div>
      <div>
        <label htmlFor="instructions" className="font-bold">
          {t("やり方")}
        </label>
        <p id="instructions-hint" className="text-sm text-slate-600">
          {t("1行に1つずつ書くと、番号が付きます。")}
        </p>
        <textarea
          id="instructions"
          name="instructions"
          rows={5}
          defaultValue={initial?.instructions.join("\n")}
          aria-invalid={Boolean(errors.instructions)}
          aria-describedby="instructions-hint instructions-error"
          className={textareaClass}
        />
        <FieldError id="instructions-error" message={errors.instructions} />
      </div>
      <MenuEnglishFields
        initial={initial}
        errors={errors}
        readJapanese={() => readJapanese(formRef.current!)}
        onBusy={setDrafting}
      />
      <TagChips
        legend={t("タグ（任意・複数選べます）")}
        tags={tags}
        defaultIds={initial?.tags.map((tag) => tag.tag_id)}
      />

      <fieldset className="space-y-4">
        <legend className="font-bold">{t("動画（任意）")}</legend>
        <div>
          <label htmlFor="video_id" className="text-sm font-bold">
            {t("使う動画")}
          </label>
          <select
            id="video_id"
            name="video_id"
            value={videoId}
            onChange={(event) => setVideoId(event.target.value)}
            className={inputClass}
          >
            <option value="">{t("動画なし")}</option>
            {videos.map(({ id, title }) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </select>
          {videos.length === 0 && (
            <p className="mt-2 text-sm text-slate-700">
              {t("動画を付けるには、先に「動画」画面でURLを登録してください。")}
            </p>
          )}
        </div>
        {video && (
          <>
            <input type="hidden" name="video_provider" value={video.provider} />
            {guideOnly && (
              <p className="text-sm text-slate-700">
                {t(
                  "{service}の動画は、指定した時間だけを再生できません。時間を入れると「見る場面」として表示します。全体を見せるときは空のままにします。",
                  { service: providerLabels[video.provider] },
                )}
              </p>
            )}
            <div className="grid grid-cols-2 gap-4">
              <TextField
                name="start"
                label="開始（分:秒）"
                placeholder="0:15"
                autoComplete="off"
                value={startText}
                onChange={(event) => setStartText(event.target.value)}
                error={errors.start}
              />
              <TextField
                name="end"
                label="終了（分:秒）"
                placeholder="0:40"
                autoComplete="off"
                value={endText}
                onChange={(event) => setEndText(event.target.value)}
                error={errors.end}
              />
            </div>
            {segment ? (
              <SegmentPlayer
                key={`${video.id}-${startText}-${endText}`}
                segment={segment}
                title={t("確認用")}
              />
            ) : (
              <p className="text-sm text-slate-700">
                {t("開始と終了を正しく入れると、ここで再生して確かめられます。")}
              </p>
            )}
          </>
        )}
      </fieldset>

      <FieldError id="form-error" message={failed ?? state.message} />
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          className="btn-primary flex-[1_0_auto]"
          disabled={pending || drafting}
        >
          {pending ? t("保存中…") : submitLabel}
        </button>
        <Link href={cancelHref} className="btn-secondary">
          {t("保存せずに戻る")}
        </Link>
      </div>
    </form>
  );
}

function readJapanese(form: HTMLFormElement) {
  const data = new FormData(form);
  const text = (name: string) => String(data.get(name) ?? "");
  return { name: text("name"), purpose: text("purpose"), instructions: text("instructions") };
}

function toText(seconds: number | null | undefined): string {
  return typeof seconds === "number" ? formatTime(seconds) : "";
}
