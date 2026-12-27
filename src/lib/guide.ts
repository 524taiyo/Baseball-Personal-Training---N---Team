import type { Role } from "@/lib/viewer";

export type GuideStep = {
  text: string;
  /** 画面の画像。/public/guide/ にあり、npm run guide:shots で撮り直す */
  image?: string;
  icon?: "share" | "more";
};
export type Guide = { id: string; title: string; note?: string; steps: GuideStep[] };

const withImages = (id: string, title: string, texts: string[], note?: string): Guide => ({
  id,
  title,
  note,
  steps: texts.map((text, index) => ({ text, image: `${id}-${index + 1}` })),
});

export const commonGuides: Guide[] = [
  {
    id: "install-iphone",
    title: "ホーム画面に追加する（iPhone）",
    note: "追加した後の初回は、もう一度ログインが必要なことがあります。",
    steps: [
      { text: "Safariで、このアプリを開きます。" },
      {
        text: "共有ボタン（四角から上向きの矢印）を押します。見当たらないときは、先に「…」を押します。",
        icon: "share",
      },
      { text: "一覧を下へ動かし、「ホーム画面に追加」を押します。" },
      { text: "右上の「追加」を押します。ホーム画面のアイコンから開けます。" },
    ],
  },
  {
    id: "install-android",
    title: "ホーム画面に追加する（Android）",
    steps: [
      { text: "Chromeで、このアプリを開きます。" },
      { text: "右上の「︙」を押します。", icon: "more" },
      { text: "「ホーム画面に追加」を押し、「インストール」か「追加」を選びます。" },
    ],
  },
  {
    id: "password",
    title: "パスワードを忘れたとき",
    steps: [
      { text: "保護者は担当コーチへ、コーチは管理者へ、再設定リンクを頼みます。" },
      { text: "届いたリンクを開き、新しいパスワードを入力して変更します。" },
    ],
  },
];

export const roleGuides: { role: Role; title: string; guides: Guide[] }[] = [
  {
    role: "guardian",
    title: "保護者・選手",
    guides: [
      withImages("family-practice", "今日の練習を見る", [
        "「いまの練習」で、練習メニューの名前を押します。",
        "何のための練習かと、やり方を読んで練習します。",
      ]),
      withImages(
        "family-video",
        "練習の動画を送る",
        [
          "練習メニューを開き、「動画を撮る・選ぶ」を押します。",
          "動画を確かめて、「この動画を送る」を押します。",
        ],
        "10秒以内の動画を送れます。メニューごとに、最新と前回の2本が残ります。",
      ),
      withImages("family-reply", "コーチの返信を読む", [
        "返信が届くと「いまの練習」の上に出ます。「〜の返信を読む」を押します。",
        "動画の下に、コーチの返信が出ます。",
      ]),
      withImages("family-photo", "身体写真を登録する", [
        "「写真」を押します。",
        "初めてのときは、説明を読んでチェックを付け、「同意する」を押します。",
        "撮影日を選び、正面・横・背面の写真を選びます。1枚だけでも登録できます。",
        "「登録する」を押します。",
      ]),
      withImages("family-profile", "身長や球速を直す", [
        "「プロフィール」を開き、「プロフィールを編集する」を押します。",
        "数字を直して、「変更を保存する」を押します。",
      ]),
    ],
  },
  {
    role: "coach",
    title: "コーチ",
    guides: [
      withImages(
        "coach-register",
        "選手を登録して、保護者を招待する",
        [
          "担当選手の画面で「選手を登録する」を押します。",
          "名前を入力して、登録します。",
          "「保護者の招待リンクを発行する」を押します。",
          "リンクをコピーして、保護者に送ります。",
        ],
        "保護者が登録して同意すると、プロフィールや練習メニューを入れられます。",
      ),
      withImages("coach-assign", "練習メニューを配信する", [
        "選手の画面で「練習メニューを作成する」を押します。",
        "「ピッチング」「体づくり」などの分野で切り替え、配信するメニューにチェックを付けます。いくつでも選べます。",
        "開始日と、1週間か2週間かを選びます。",
        "下のボタンで配信します。",
      ]),
      withImages("coach-reply", "動画に返信する", [
        "担当選手の画面で、返信を待っている動画を押します。",
        "動画を見て返信を書き、「返信を送る」を押します。",
      ]),
      withImages("coach-issue", "選手の課題を追加する", [
        "選手の画面の下にある「新しい課題を書く」を押します。",
        "課題を書いて、「課題を追加する」を押します。",
      ]),
      withImages("coach-photo", "身体写真を比べて評価する", [
        "選手の画面で「写真」を押します。",
        "比べたい2日を選び、「この2日を比べる」を押します。",
        "評価を書いて、「評価を保存する」を押します。",
      ]),
    ],
  },
  {
    role: "admin",
    title: "管理者",
    guides: [
      withImages("admin-invite", "コーチを招待する", [
        "「コーチの招待リンクを発行する」を押します。",
        "リンクをコピーして、コーチに送ります。",
      ]),
      withImages("admin-menu", "動画と練習メニューを登録する", [
        "「動画」を開き、「動画を登録する」を押します。",
        "YouTubeのURLと名前を入れ、種類を選んで登録します。",
        "「この動画からドリルを追加する」を押します。",
        "名前・目的・やり方・動画の時間を入れて、登録します。",
      ]),
      withImages("admin-password", "パスワードの再設定リンクを出す", [
        "「利用者・選手」の下にある利用者から、名前を押します。",
        "「パスワード再設定リンクを発行する」を押し、出たリンクを本人に送ります。",
      ]),
      withImages(
        "admin-delete",
        "選手の情報をすべて消す",
        ["選手の画面の一番下で「この選手の情報をすべて消す」を押します。"],
        "写真・動画・記録がすべて消え、元に戻せません。指導が終わっただけのときは、担当コーチの「指導を終了する」を使います。",
      ),
    ],
  },
];
