import type { Player } from "@/lib/types";

// すべて架空の選手。実在の選手の情報は入れないこと。
export const players: Player[] = [
  {
    id: "player-1",
    name: "青空 ツバサ",
    grade: "小学6年生",
    positions: ["投手", "遊撃手"],
    issues: ["軸足が安定しない", "上半身が早く開く"],
  },
  {
    id: "player-2",
    name: "星野 ヒカル",
    grade: "中学1年生",
    positions: ["投手"],
    issues: ["股関節の動きが硬い", "踏み出した足がぐらつく"],
  },
  {
    id: "player-3",
    name: "朝日 ミナト",
    grade: "中学2年生",
    positions: ["投手", "一塁手"],
    issues: ["胸まわりが硬い", "腕だけで投げてしまう"],
  },
  {
    id: "player-4",
    name: "海原 ソラ",
    grade: "小学5年生",
    positions: ["投手", "外野手"],
    issues: ["片足で立つとふらつく"],
  },
];

export function findPlayer(id: string): Player | undefined {
  return players.find((player) => player.id === id);
}
