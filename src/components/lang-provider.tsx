"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { japanese, makeTranslate, type Dictionary, type Lang } from "@/lib/i18n/translate";

const LangContext = createContext(japanese);

/** 端末で動く部品に、言語を伝える。対訳は、英語のときだけ送る */
export function LangProvider({
  lang,
  dictionary,
  children,
}: {
  lang: Lang;
  dictionary: Dictionary | null;
  children: ReactNode;
}) {
  const value = useMemo(() => makeTranslate(lang, dictionary), [lang, dictionary]);
  return <LangContext value={value}>{children}</LangContext>;
}

export const useT = () => useContext(LangContext);
