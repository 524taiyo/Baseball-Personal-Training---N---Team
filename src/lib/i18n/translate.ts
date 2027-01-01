export type Lang = "ja" | "en";
export type Dictionary = Record<string, string>;
type Params = Record<string, string | number>;

/** 日本語の文をそのまま見出しにして、選んだ言語の文にする。lang は、日付の書き方に使う */
export type Translate = ((text: string, params?: Params) => string) & { lang: Lang };

const fill = (text: string, params: Params) =>
  text.replace(/\{(\w+)\}/g, (whole, name: string) => String(params[name] ?? whole));

/**
 * dictionary がなければ日本語のまま返す。訳がない文も日本語のまま出す（画面は止めない）。
 * 「残り5日」のように数字を含む文は、数字を {0}、{1} に置き換えた見出しでも探す
 */
export function makeTranslate(lang: Lang, dictionary: Dictionary | null): Translate {
  const find = (text: string): string => {
    if (!dictionary) return text;
    if (Object.hasOwn(dictionary, text)) return dictionary[text]!;
    const numbers: string[] = [];
    const key = text.replace(/\d+/g, (value) => `{${numbers.push(value) - 1}}`);
    return numbers.length > 0 && Object.hasOwn(dictionary, key)
      ? fill(dictionary[key]!, Object.fromEntries(numbers.entries()))
      : text;
  };
  return Object.assign(
    (text: string, params?: Params) => (params ? fill(find(text), params) : find(text)),
    { lang },
  );
}

/** 名前やタグを並べる */
export const joinWords = (words: string[], { lang }: Translate) =>
  words.join(lang === "en" ? ", " : "、");
/** 短い説明を並べる */
export const joinParts = (parts: string[], { lang }: Translate) =>
  parts.join(lang === "en" ? " · " : "・");

export const isLang = (value: unknown): value is Lang => value === "ja" || value === "en";

export const japanese = makeTranslate("ja", null);
