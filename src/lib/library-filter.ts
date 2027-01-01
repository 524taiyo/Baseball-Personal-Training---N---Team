import type { MenuArea } from "./menu-areas";

export type LibraryItem = {
  id: string;
  href: string;
  name: string;
  areas: MenuArea[];
  /** 名前の下に出す説明 */
  lines: string[];
  /** 名前のほかに、検索で探せる言葉 */
  words: string[];
  mine: boolean;
  tagIds?: string[];
  provider?: string;
};

export type LibraryFilter = {
  text: string;
  owner: "" | "mine" | "others";
  area: "" | MenuArea;
  tagId: string;
  provider: string;
};

export const NO_FILTER: LibraryFilter = { text: "", owner: "", area: "", tagId: "", provider: "" };

/** 全角と半角、大文字と小文字、カタカナとひらがなの違いを無視する */
function normalize(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (kana) => String.fromCharCode(kana.charCodeAt(0) - 0x60));
}

/** 選んだ条件のすべてに合うものを返す。空白で区切った言葉も、すべて含むものだけ */
export function filterLibrary(items: LibraryItem[], filter: LibraryFilter): LibraryItem[] {
  const words = normalize(filter.text).split(/\s+/).filter(Boolean);
  return items.filter((item) => {
    const target = normalize([item.name, ...item.words].join("\n"));
    return (
      words.every((word) => target.includes(word)) &&
      (!filter.owner || item.mine === (filter.owner === "mine")) &&
      (!filter.area || item.areas.includes(filter.area)) &&
      (!filter.tagId || Boolean(item.tagIds?.includes(filter.tagId))) &&
      (!filter.provider || item.provider === filter.provider)
    );
  });
}
