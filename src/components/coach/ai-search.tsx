"use client";

import { useState, useTransition } from "react";
import { suggestTags } from "@/actions/ai-search";
import { VoiceInput } from "@/components/coach/voice-input";
import { useT } from "@/components/lang-provider";
import { FieldError, textareaClass } from "@/components/ui";
import { AI_TEXT_MAX_LENGTH } from "@/lib/ai-search";
import { appendText } from "@/lib/voice";

/** 課題の文章から、登録済みのタグを選ぶ。メニューを決めるのはコーチ */
export function AiSearch({
  issues,
  onFound,
}: {
  issues: string[];
  onFound: (tagIds: string[]) => void;
}) {
  const t = useT();
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");
  const [found, setFound] = useState(0);
  const [pending, startTransition] = useTransition();

  function search() {
    if (pending) return;
    setMessage("");
    setFound(0);
    startTransition(async () => {
      const result = await suggestTags(text).catch(() => ({
        tagIds: undefined,
        message: t("AIで探せませんでした。電波を確かめるか、下のタグから選んで探してください。"),
      }));
      setMessage(result.message ?? "");
      if (!result.tagIds) return;
      setFound(result.tagIds.length);
      onFound(result.tagIds);
    });
  }

  return (
    <details className="card">
      <summary className="flex min-h-11 cursor-pointer items-center font-bold">
        {t("課題の文章や声で探す")}
      </summary>
      <div className="space-y-3 pt-2">
        <div>
          <label htmlFor="ai-text" className="font-bold">
            {t("課題からAIで探す")}
          </label>
          <p id="ai-note" className="mt-1 text-sm text-slate-700">
            {t("課題の文章を外部のAIへ送ります。登録済みの名前は自動で伏せますが、")}
            <strong>{t("愛称や学校名など、個人が分かることは書かないでください。")}</strong>
          </p>
        </div>
        {issues.length > 0 && (
          <div>
            <p className="text-sm font-bold">{t("登録済みの課題を使う")}</p>
            <ul className="mt-1 flex flex-wrap gap-2">
              {issues.map((issue, index) => (
                <li key={index}>
                  <button
                    type="button"
                    className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 text-left text-sm hover:bg-slate-100"
                    onClick={() => setText(issue)}
                  >
                    {issue}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <textarea
          id="ai-text"
          rows={2}
          value={text}
          maxLength={AI_TEXT_MAX_LENGTH}
          placeholder={t("例：投げるときに体が早く開いてしまう")}
          onChange={(event) => setText(event.target.value)}
          aria-invalid={Boolean(message)}
          aria-describedby={message ? "ai-note ai-error" : "ai-note"}
          className={textareaClass}
        />
        <FieldError id="ai-error" message={message} />
        <VoiceInput onText={(spoken) => setText((current) => appendText(current, spoken))} />
        <button type="button" className="btn-primary w-full" disabled={pending} onClick={search}>
          {pending ? t("探しています…") : t("AIで探す")}
        </button>
        {found > 0 && (
          <p role="status" className="font-bold text-brand-dark">
            {t("AIがタグを{found}件選びました。合わないタグは下で外せます。", { found })}
          </p>
        )}
      </div>
    </details>
  );
}
