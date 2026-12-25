import type { MenuCategory, TrainingMenu } from "@/lib/types";

export const categoryLabels: Record<MenuCategory, string> = {
  technical: "技術系",
  physical: "身体系",
};

// 動作確認用の見本。実際の指導に使う内容は Phase 3 で管理者が登録する。
export const menus: TrainingMenu[] = [
  {
    id: "tech-balance",
    name: "片足バランスからのシャドーピッチング",
    category: "technical",
    purpose: "軸足でしっかり立ってから投げる感覚を身につける。",
    instructions: [
      "タオルを持ち、投げるときと同じように足を上げる。",
      "軸足でふらつかずに立てたら、そのまま前へ踏み出す。",
      "ゆっくり腕を振り、最後の姿勢で止まる。",
    ],
  },
  {
    id: "tech-hip-lead",
    name: "壁を使ったヒップファースト",
    category: "technical",
    purpose: "おしりから前に進む動きを覚える。",
    instructions: [
      "投げる方向の壁の横に、少しはなれて立つ。",
      "足を上げ、おしりの横から壁に近づく。",
      "頭が先に出ないように、壁に軽くふれる。",
    ],
  },
  {
    id: "tech-separation",
    name: "ステップ・アンド・ツイスト",
    category: "technical",
    purpose: "下半身と上半身を順番に動かし、体が早く開くのを防ぐ。",
    instructions: [
      "投げるときの幅に足を開いて立つ。",
      "胸は横に向けたまま、先に腰を前へ回す。",
      "腰のあとから、胸と腕を回す。",
    ],
  },
  {
    id: "tech-kneeling",
    name: "片ひざ立ちスロー",
    category: "technical",
    purpose: "腕だけに頼らず、胸の動きを使って投げる。",
    instructions: [
      "投げる腕と同じ側のひざを床につける。",
      "胸を張り、近くの相手に軽く投げる。",
      "投げ終わったら、体を前にたおす。",
    ],
  },
  {
    id: "tech-finish",
    name: "フィニッシュ姿勢キープ",
    category: "technical",
    purpose: "踏み出した足で体を支え、最後まで安定して投げる。",
    instructions: [
      "タオルを持ち、ゆっくり投げる動きをする。",
      "投げ終わったら、踏み出した足だけで立つ。",
      "ひざと足先を同じ向きにして止まる。",
    ],
  },
  {
    id: "phys-hip-hinge",
    name: "ヒップヒンジ",
    category: "physical",
    purpose: "股関節から体を曲げ、おしりと太もものうらを使う。",
    instructions: [
      "足を肩幅に開き、ひざを少しゆるめる。",
      "背中をまっすぐにしたまま、おしりを後ろに引く。",
      "おしりに力を入れて、元の姿勢にもどる。",
    ],
  },
  {
    id: "phys-single-leg",
    name: "片足立ちバランス",
    category: "physical",
    purpose: "片足でも体がぶれない土台をつくる。",
    instructions: [
      "まわりに物がない場所で、片足で立つ。",
      "骨ばんを水平に保ち、まっすぐ前を見る。",
      "反対の足でも同じように行う。",
    ],
  },
  {
    id: "phys-thoracic",
    name: "四つんばいの胸ひねり",
    category: "physical",
    purpose: "胸まわりをやわらかくし、腕を振りやすくする。",
    instructions: [
      "四つんばいになり、片手を頭の後ろに置く。",
      "ひじを天井に向けるように、胸をゆっくり開く。",
      "腰は動かさず、反対側も行う。",
    ],
  },
  {
    id: "phys-lunge",
    name: "フロントランジ",
    category: "physical",
    purpose: "踏み出した足で体を受け止める力をつける。",
    instructions: [
      "まっすぐ立ち、片足を大きく前に出す。",
      "体を起こしたまま、ゆっくりしずむ。",
      "前の足で床を押し、元の位置にもどる。",
    ],
  },
  {
    id: "phys-hip-stretch",
    name: "股関節のストレッチ",
    category: "physical",
    purpose: "股関節を動かしやすくし、足を踏み出しやすくする。",
    instructions: [
      "片ひざを床につけ、反対の足を前に出す。",
      "体を起こしたまま、ゆっくり前に体重をかける。",
      "痛みがない範囲で止まり、反対側も行う。",
    ],
  },
];

export function findMenu(id: string): TrainingMenu | undefined {
  return menus.find((menu) => menu.id === id);
}
