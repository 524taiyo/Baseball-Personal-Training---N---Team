import type { Lang } from "./i18n/translate";

/**
 * 保護者への説明文。
 * 内容を変えるときは、前の版を残したまま新しい版を足す（誰がどの版に同意したかを残すため）。
 * 最新の版は、英語の訳（currentInEnglish）も一緒に直す。
 * 専門家の確認は受けていない（2027-01-01 発注者の判断）。
 */
type Section = { title: string; body: string };

/** 選手情報・動画・AIの扱い。同意するまで、名前のほかは登録できない */
export const PLAYER_CONSENT_VERSION = 8;

const playerVersions: Record<number, Section[]> = {
  1: [
    {
      title: "何のために使うか",
      body: "選手に合った練習メニューを作り、動画を見て助言するためだけに使います。広告・SNS・ほかの選手への紹介には使いません。病気やけがの診断はしません。",
    },
    {
      title: "登録するもの",
      body: "選手の名前、ポジション、投打、身長、体重、球速、怪我・痛み、練習の課題、届いた練習メニュー、練習動画、コーチの返信です。保護者の名前とメールアドレスも、ログインのために保存します。怪我・痛みは書かなくても使えます。",
    },
    {
      title: "見られる人",
      body: "担当コーチ、招待された保護者・選手、管理者です。ほかの選手や保護者は見られません。",
    },
    {
      title: "保存する場所",
      body: "外部のデータ保存サービス（Supabase、東京）に、公開しない設定で保存します。画面の表示にはVercelのサービスを使います。",
    },
    {
      title: "AIの利用",
      body: "コーチは、課題に合うメニューを探すときに外部のAI（Cloudflare）を使うことがあります。送るのは課題の文章かコーチの声だけで、登録した名前は文章から自動で除きます。動画・写真・体格・怪我の情報を、アプリからAIへ送ることはありません。",
    },
    {
      title: "消すとき",
      body: "動画は、ドリルごとに最新と前回だけを残します。指導が終わったら動画と写真をすぐに消し、その他の情報は1年後に消します。途中でも、担当コーチか管理者に頼めば、すべてすぐに消します。故障に備えた控えには、消した後も最大7日ほど文字の情報が残ります。",
    },
    {
      title: "身体写真は別に確認します",
      body: "身体写真の登録は、「写真」の画面で別に同意した場合だけ行います。",
    },
    {
      title: "同意は自由です",
      body: "同意しない場合、このアプリは使えません。分からないことは、同意する前に担当コーチに聞いてください。",
    },
  ],
  2: [
    {
      title: "何のために使うか",
      body: "選手に合った練習メニューを作り、動画を見て助言するためだけに使います。広告・SNS・ほかの選手への紹介には使いません。病気やけがの診断はしません。",
    },
    {
      title: "登録するもの",
      body: "選手の名前、ポジション、投打、身長、体重、球速、怪我・痛み、練習の課題、届いた練習メニュー、練習動画、コーチの返信です。保護者の名前とメールアドレスも、ログインのために保存します。怪我・痛みは書かなくても使えます。",
    },
    {
      title: "見られる人",
      body: "担当コーチ、招待された保護者・選手、管理者です。ほかの選手や保護者は見られません。",
    },
    {
      title: "保存する場所",
      body: "外部のデータ保存サービス（Supabase、東京）に、公開しない設定で保存します。画面の表示にはVercelのサービスを使います。",
    },
    {
      title: "見本の動画",
      body: "練習の見本として、YouTube・Instagram・Xの動画を画面の中に表示することがあります。「動画を見る」を押すと、そのサービスに、見ている端末の情報（IPアドレスなど）と、このアプリから見たことが伝わります。そのサービスにログインしていると、見た人の記録に残ることがあります。選手の名前や登録した情報を、アプリから送ることはありません。",
    },
    {
      title: "AIの利用",
      body: "コーチは、課題に合うメニューを探すときに外部のAI（Cloudflare）を使うことがあります。送るのは課題の文章かコーチの声だけで、登録した名前は文章から自動で除きます。動画・写真・体格・怪我の情報を、アプリからAIへ送ることはありません。",
    },
    {
      title: "消すとき",
      body: "動画は、ドリルごとに最新と前回だけを残します。指導が終わったら動画と写真をすぐに消し、その他の情報は1年後に消します。途中でも、担当コーチか管理者に頼めば、すべてすぐに消します。故障に備えた控えには、消した後も最大7日ほど文字の情報が残ります。",
    },
    {
      title: "身体写真は別に確認します",
      body: "身体写真の登録は、「写真」の画面で別に同意した場合だけ行います。",
    },
    {
      title: "同意は自由です",
      body: "同意しない場合、このアプリは使えません。分からないことは、同意する前に担当コーチに聞いてください。",
    },
  ],
  3: [
    {
      title: "何のために使うか",
      body: "選手に合った練習メニューを作り、動画を見て助言するためだけに使います。広告・SNS・ほかの選手への紹介には使いません。病気やけがの診断はしません。",
    },
    {
      title: "登録するもの",
      body: "選手の名前、ポジション、投打、身長、体重、球速、怪我・痛み、練習の課題、届いた練習メニュー、練習動画、コーチの返信です。保護者の名前とメールアドレスも、ログインのために保存します。怪我・痛みは書かなくても使えます。",
    },
    {
      title: "見られる人",
      body: "担当コーチ、招待された保護者・選手、管理者です。ほかの選手や保護者は見られません。",
    },
    {
      title: "保存する場所",
      body: "外部のデータ保存サービス（Supabase、東京）に、公開しない設定で保存します。画面の表示にはVercelのサービスを使います。",
    },
    {
      title: "見本の動画",
      body: "練習の見本として、YouTube・Instagram・Xの動画を画面の中に表示することがあります。「動画を見る」を押すと、そのサービスに、見ている端末の情報（IPアドレスなど）と、このアプリから見たことが伝わります。そのサービスにログインしていると、見た人の記録に残ることがあります。選手の名前や登録した情報を、アプリから送ることはありません。",
    },
    {
      title: "スマホへの通知",
      body: "通知を受け取る設定にした人のスマホに、練習メニューの配信や動画の送信などを知らせます。通知には選手とコーチの名前と用件が入り、ロック中の画面にも出ることがあります。通知は、AppleやGoogleなど端末の会社の仕組みを通りますが、内容は暗号にして送ります。怪我や体格、コメントの文章は入れません。設定は、いつでも止められます。",
    },
    {
      title: "AIの利用",
      body: "コーチは、課題に合うメニューを探すときに外部のAI（Cloudflare）を使うことがあります。送るのは課題の文章かコーチの声だけで、登録した名前は文章から自動で除きます。動画・写真・体格・怪我の情報を、アプリからAIへ送ることはありません。",
    },
    {
      title: "消すとき",
      body: "動画は、ドリルごとに最新と前回だけを残します。指導が終わったら動画と写真をすぐに消し、その他の情報は1年後に消します。途中でも、担当コーチか管理者に頼めば、すべてすぐに消します。故障に備えた控えには、消した後も最大7日ほど文字の情報が残ります。",
    },
    {
      title: "身体写真は別に確認します",
      body: "身体写真の登録は、「写真」の画面で別に同意した場合だけ行います。",
    },
    {
      title: "同意は自由です",
      body: "同意しない場合、このアプリは使えません。分からないことは、同意する前に担当コーチに聞いてください。",
    },
  ],
  4: [
    {
      title: "何のために使うか",
      body: "選手に合った練習メニューを作り、動画を見て助言するためだけに使います。広告・SNS・ほかの選手への紹介には使いません。病気やけがの診断はしません。",
    },
    {
      title: "登録するもの",
      body: "選手の名前、ポジション、投打、身長、体重、球速、怪我・痛み、練習の課題、届いた練習メニュー、練習動画、コーチの返信、コーチとの連絡の内容です。保護者の名前とメールアドレスも、ログインのために保存します。怪我・痛みは書かなくても使えます。",
    },
    {
      title: "見られる人",
      body: "担当コーチ、招待された保護者・選手、管理者です。コーチとの連絡を見られるのは、相手のコーチ、招待された保護者・選手、管理者だけです。ほかの選手や保護者は見られません。",
    },
    {
      title: "保存する場所",
      body: "外部のデータ保存サービス（Supabase、東京）に、公開しない設定で保存します。画面の表示にはVercelのサービスを使います。",
    },
    {
      title: "見本の動画",
      body: "練習の見本として、YouTube・Instagram・Xの動画を画面の中に表示することがあります。「動画を見る」を押すと、そのサービスに、見ている端末の情報（IPアドレスなど）と、このアプリから見たことが伝わります。そのサービスにログインしていると、見た人の記録に残ることがあります。選手の名前や登録した情報を、アプリから送ることはありません。",
    },
    {
      title: "スマホへの通知",
      body: "通知を受け取る設定にした人のスマホに、練習メニューの配信や動画の送信などを知らせます。通知には選手とコーチの名前と用件が入り、ロック中の画面にも出ることがあります。通知は、AppleやGoogleなど端末の会社の仕組みを通りますが、内容は暗号にして送ります。怪我や体格、コメントや連絡の文章は入れません。設定は、いつでも止められます。",
    },
    {
      title: "AIの利用",
      body: "コーチは、課題に合うメニューを探すときに外部のAI（Cloudflare）を使うことがあります。送るのは課題の文章かコーチの声だけで、登録した名前は文章から自動で除きます。動画・写真・体格・怪我・連絡の情報を、アプリからAIへ送ることはありません。",
    },
    {
      title: "消すとき",
      body: "動画は、ドリルごとに最新と前回だけを残します。指導が終わったら動画と写真をすぐに消し、その他の情報は1年後に消します。途中でも、担当コーチか管理者に頼めば、すべてすぐに消します。故障に備えた控えには、消した後も最大7日ほど文字の情報が残ります。",
    },
    {
      title: "身体写真は別に確認します",
      body: "身体写真の登録は、「写真」の画面で別に同意した場合だけ行います。",
    },
    {
      title: "同意は自由です",
      body: "同意しない場合、このアプリは使えません。分からないことは、同意する前に担当コーチに聞いてください。",
    },
  ],
  5: [
    {
      title: "何のために使うか",
      body: "選手に合った練習メニューを作り、動画を見て助言するためだけに使います。広告・SNS・ほかの選手への紹介には使いません。病気やけがの診断はしません。",
    },
    {
      title: "登録するもの",
      body: "選手の名前、ポジション、投打、身長、体重、球速、怪我・痛み、練習の課題、届いた練習メニュー、練習動画、コーチの返信、コーチとの連絡の内容です。保護者の名前とメールアドレスも、ログインのために保存します。怪我・痛みは書かなくても使えます。",
    },
    {
      title: "見られる人",
      body: "担当コーチ、招待された保護者・選手、管理者です。コーチとの連絡を見られるのは、相手のコーチ、招待された保護者・選手、管理者だけです。ほかの選手や保護者は見られません。",
    },
    {
      title: "保存する場所",
      body: "外部のデータ保存サービス（Supabase、東京）に、公開しない設定で保存します。画面の表示にはVercelのサービスを使います。",
    },
    {
      title: "見本の動画",
      body: "練習の見本として、YouTube・Instagram・Xの動画を画面の中に表示することがあります。「動画を見る」を押すと、そのサービスに、見ている端末の情報（IPアドレスなど）と、このアプリから見たことが伝わります。そのサービスにログインしていると、見た人の記録に残ることがあります。選手の名前や登録した情報を、アプリから送ることはありません。",
    },
    {
      title: "スマホへの通知",
      body: "通知を受け取る設定にした人のスマホに、練習メニューの配信や動画の送信などを知らせます。通知には選手とコーチの名前と用件が入り、ロック中の画面にも出ることがあります。通知は、AppleやGoogleなど端末の会社の仕組みを通りますが、内容は暗号にして送ります。怪我や体格、コメントや連絡の文章は入れません。LINEでも受け取る設定にした人には、同じ通知を公式LINE（LINEヤフー株式会社）からも送ります。そのとき、選手とコーチの名前と用件がLINEヤフー株式会社に渡り、その人のLINEを見分ける番号をアプリに保存します。設定は、いつでも止められます。",
    },
    {
      title: "AIの利用",
      body: "コーチは、課題に合うメニューを探すときに外部のAI（Cloudflare）を使うことがあります。送るのは課題の文章かコーチの声だけで、登録した名前は文章から自動で除きます。動画・写真・体格・怪我・連絡の情報を、アプリからAIへ送ることはありません。",
    },
    {
      title: "消すとき",
      body: "動画は、ドリルごとに最新と前回だけを残します。指導が終わったら動画と写真をすぐに消し、その他の情報は1年後に消します。途中でも、担当コーチか管理者に頼めば、すべてすぐに消します。故障に備えた控えには、消した後も最大7日ほど文字の情報が残ります。",
    },
    {
      title: "身体写真は別に確認します",
      body: "身体写真の登録は、「写真」の画面で別に同意した場合だけ行います。",
    },
    {
      title: "同意は自由です",
      body: "同意しない場合、このアプリは使えません。分からないことは、同意する前に担当コーチに聞いてください。",
    },
  ],
  6: [
    {
      title: "何のために使うか",
      body: "選手に合った練習メニューを作り、動画を見て助言するためだけに使います。広告・SNS・ほかの選手への紹介には使いません。病気やけがの診断はしません。",
    },
    {
      title: "登録するもの",
      body: "選手の名前、ポジション、投打、身長、体重、球速（体重と球速は、変化が分かるように日付ごとの記録も残します）、怪我・痛み、練習の課題、届いた練習メニュー、練習動画、コーチの返信、コーチとの連絡の内容です。保護者の名前とメールアドレスも、ログインのために保存します。怪我・痛みは書かなくても使えます。",
    },
    {
      title: "見られる人",
      body: "担当コーチ、招待された保護者・選手、管理者です。コーチとの連絡を見られるのは、相手のコーチ、招待された保護者・選手、管理者だけです。ほかの選手や保護者は見られません。",
    },
    {
      title: "保存する場所",
      body: "外部のデータ保存サービス（Supabase、東京）に、公開しない設定で保存します。画面の表示にはVercelのサービスを使います。",
    },
    {
      title: "見本の動画",
      body: "練習の見本として、YouTube・Instagram・Xの動画を画面の中に表示することがあります。「動画を見る」を押すと、そのサービスに、見ている端末の情報（IPアドレスなど）と、このアプリから見たことが伝わります。そのサービスにログインしていると、見た人の記録に残ることがあります。選手の名前や登録した情報を、アプリから送ることはありません。",
    },
    {
      title: "スマホへの通知",
      body: "通知を受け取る設定にした人のスマホに、練習メニューの配信や動画の送信などを知らせます。通知には選手とコーチの名前と用件が入り、ロック中の画面にも出ることがあります。通知は、AppleやGoogleなど端末の会社の仕組みを通りますが、内容は暗号にして送ります。怪我や体格、コメントや連絡の文章は入れません。LINEでも受け取る設定にした人には、同じ通知を公式LINE（LINEヤフー株式会社）からも送ります。そのとき、選手とコーチの名前と用件がLINEヤフー株式会社に渡り、その人のLINEを見分ける番号をアプリに保存します。設定は、いつでも止められます。",
    },
    {
      title: "AIの利用",
      body: "コーチは、課題に合うメニューを探すときに外部のAI（Cloudflare）を使うことがあります。送るのは課題の文章かコーチの声だけで、登録した名前は文章から自動で除きます。動画・写真・体格・怪我・連絡の情報を、アプリからAIへ送ることはありません。",
    },
    {
      title: "消すとき",
      body: "動画は、ドリルごとに最新と前回だけを残します。指導が終わったら動画と写真をすぐに消し、その他の情報は1年後に消します。途中でも、担当コーチか管理者に頼めば、すべてすぐに消します。故障に備えた控えには、消した後も最大7日ほど文字の情報が残ります。",
    },
    {
      title: "身体写真は別に確認します",
      body: "身体写真の登録は、「写真」の画面で別に同意した場合だけ行います。",
    },
    {
      title: "同意は自由です",
      body: "同意しない場合、このアプリは使えません。分からないことは、同意する前に担当コーチに聞いてください。",
    },
  ],
  7: [
    {
      title: "何のために使うか",
      body: "選手に合った練習メニューを作り、動画を見て助言するためだけに使います。広告・SNS・ほかの選手への紹介には使いません。病気やけがの診断はしません。",
    },
    {
      title: "登録するもの",
      body: "選手の名前、ポジション、投打、身長、体重、球速（体重と球速は、変化が分かるように日付ごとの記録も残します）、怪我・痛み、練習の課題、届いた練習メニュー、練習動画、コーチの返信、コーチとの連絡の内容です。保護者の名前とメールアドレスも、ログインのために保存します。怪我・痛みは書かなくても使えます。",
    },
    {
      title: "見られる人",
      body: "担当コーチ、招待された保護者・選手、管理者です。コーチとの連絡を見られるのは、相手のコーチ、招待された保護者・選手、管理者だけです。ほかの選手や保護者は見られません。",
    },
    {
      title: "保存する場所",
      body: "外部のデータ保存サービス（Supabase、東京）に、公開しない設定で保存します。画面の表示にはVercelのサービスを使います。",
    },
    {
      title: "見本の動画",
      body: "練習の見本として、YouTube・Instagram・Xの動画を画面の中に表示することがあります。「動画を見る」を押すと、そのサービスに、見ている端末の情報（IPアドレスなど）と、このアプリから見たことが伝わります。そのサービスにログインしていると、見た人の記録に残ることがあります。選手の名前や登録した情報を、アプリから送ることはありません。",
    },
    {
      title: "スマホへの通知",
      body: "通知を受け取る設定にした人のスマホに、練習メニューの配信や動画の送信などを知らせます。通知には選手とコーチの名前と用件が入り、ロック中の画面にも出ることがあります。通知は、AppleやGoogleなど端末の会社の仕組みを通りますが、内容は暗号にして送ります。怪我や体格、コメントや連絡の文章は入れません。LINEでも受け取る設定にした人には、同じ通知を公式LINE（LINEヤフー株式会社）からも送ります。そのとき、選手とコーチの名前と用件がLINEヤフー株式会社に渡り、その人のLINEを見分ける番号をアプリに保存します。設定は、いつでも止められます。",
    },
    {
      title: "AIの利用",
      body: "コーチは、課題に合うメニューを探すときに外部のAI（Cloudflare）を使うことがあります。送るのは課題の文章かコーチの声だけで、登録した名前は文章から自動で除きます。動画・体格・怪我・連絡の情報を、アプリからAIへ送ることはありません。",
    },
    {
      title: "消すとき",
      body: "動画は、ドリルごとに最新と前回だけを残します。指導が終わったら動画をすぐに消し、その他の情報は1年後に消します。途中でも、担当コーチか管理者に頼めば、すべてすぐに消します。故障に備えた控えには、消した後も最大7日ほど文字の情報が残ります。",
    },
    {
      title: "同意は自由です",
      body: "同意しない場合、このアプリは使えません。分からないことは、同意する前に担当コーチに聞いてください。",
    },
  ],
  8: [
    {
      title: "何のために使うか",
      body: "選手に合った練習メニューを作り、動画を見て助言するためだけに使います。広告・SNS・ほかの選手への紹介には使いません。病気やけがの診断はしません。",
    },
    {
      title: "登録するもの",
      body: "選手の名前、ポジション、投打、身長、体重、球速（体重と球速は、変化が分かるように日付ごとの記録も残します）、怪我・痛み、練習の課題、届いた練習メニュー、練習動画、コーチの返信、コーチとの連絡の内容です。保護者の名前とメールアドレスも、ログインのために保存します。怪我・痛みは書かなくても使えます。",
    },
    {
      title: "見られる人",
      body: "担当コーチ、招待された保護者・選手、管理者です。コーチとの連絡を見られるのは、相手のコーチ、招待された保護者・選手、管理者だけです。ほかの選手や保護者は見られません。",
    },
    {
      title: "保存する場所",
      body: "外部のデータ保存サービス（Supabase、東京）に、公開しない設定で保存します。画面の表示にはVercelのサービスを使います。",
    },
    {
      title: "見本の動画",
      body: "練習の見本として、YouTube・Instagram・Xの動画を画面の中に表示することがあります。「動画を見る」を押すと、そのサービスに、見ている端末の情報（IPアドレスなど）と、このアプリから見たことが伝わります。そのサービスにログインしていると、見た人の記録に残ることがあります。選手の名前や登録した情報を、アプリから送ることはありません。",
    },
    {
      title: "スマホへの通知",
      body: "通知を受け取る設定にした人のスマホに、練習メニューの配信や動画の送信などを知らせます。通知には選手とコーチの名前と用件が入り、ロック中の画面にも出ることがあります。通知は、AppleやGoogleなど端末の会社の仕組みを通りますが、内容は暗号にして送ります。怪我や体格、コメントや連絡の文章は入れません。LINEでも受け取る設定にした人には、同じ通知を公式LINE（LINEヤフー株式会社）からも送ります。そのとき、選手とコーチの名前と用件がLINEヤフー株式会社に渡り、その人のLINEを見分ける番号をアプリに保存します。設定は、いつでも止められます。",
    },
    {
      title: "AIの利用",
      body: "コーチや管理者は、課題に合うメニューを探すときや、練習メニューを英語に訳すときに、外部のAI（Cloudflare）を使うことがあります。送るのは、課題の文章、コーチの声、練習メニューの文章だけで、登録した名前は文章から自動で除きます。動画・体格・怪我・連絡の情報を、アプリからAIへ送ることはありません。",
    },
    {
      title: "消すとき",
      body: "動画は、ドリルごとに最新と前回だけを残します。指導が終わったら動画をすぐに消し、その他の情報は1年後に消します。途中でも、担当コーチか管理者に頼めば、すべてすぐに消します。故障に備えた控えには、消した後も最大7日ほど文字の情報が残ります。",
    },
    {
      title: "同意は自由です",
      body: "同意しない場合、このアプリは使えません。分からないことは、同意する前に担当コーチに聞いてください。",
    },
  ],
};

/** 最新の版（第8版）の英語の訳。発注者と開発側で用意したもので、専門家の確認は受けていない */
const currentInEnglish: Section[] = [
  {
    title: "What it is used for",
    body: "We use this information only to plan practice that suits the player and to give advice on videos. We do not use it for advertising or social media, or show it to other players. We do not diagnose illness or injury.",
  },
  {
    title: "What is stored",
    body: "The player’s name, position, throwing and batting side, height, weight, pitch speed (weight and pitch speed are also kept as dated records so that changes can be seen), injuries or pain, points to work on, practice plans received, practice videos, coaches’ replies, and messages with coaches. The parent’s name and email address are also stored for logging in. You can use the app without writing anything about injuries or pain.",
  },
  {
    title: "Who can see it",
    body: "The player’s coaches, the invited parents and player, and admins. Messages with a coach can be seen only by that coach, the invited parents and player, and admins. Other players and parents cannot see any of this.",
  },
  {
    title: "Where it is stored",
    body: "In an outside data storage service (Supabase, in Tokyo), set so that it is not public. We use the Vercel service to show the pages.",
  },
  {
    title: "Example videos",
    body: "Videos from YouTube, Instagram or X may be shown inside a page as examples. When you press “Watch the video”, that service receives information about your device (such as its IP address) and the fact that you watched from this app. If you are logged in to that service, it may be kept in your history there. The app does not send the player’s name or any stored information.",
  },
  {
    title: "Notifications on your phone",
    body: "People who turn on notifications are told on their phone about things such as new practice plans and videos sent. Notifications contain the names of the player and coach and the subject, and may appear on the lock screen. They pass through the systems of the device’s company, such as Apple or Google, but the contents are encrypted. They do not include injuries, body measurements, or the text of comments or messages. People who also choose LINE get the same notifications from our official LINE account (LY Corporation). In that case the names of the player and coach and the subject are passed to LY Corporation, and the app stores a number that identifies that person’s LINE account. You can turn this off at any time.",
  },
  {
    title: "Use of AI",
    body: "When looking for drills that suit a point to work on, or translating drills into English, coaches and admins may use an outside AI service (Cloudflare). Only the text of that point, the coach’s voice, or the text of the drill is sent, and registered names are automatically removed from the text. The app does not send videos, body measurements, injuries or messages to the AI.",
  },
  {
    title: "When it is deleted",
    body: "For each drill, only the latest and previous videos are kept. When coaching ends, videos are deleted right away and all other information is deleted one year later. Before then, you can ask the player’s coach or an admin to delete everything right away. Backups kept in case of failure may hold text information for up to about 7 days after deletion.",
  },
  {
    title: "Consent is your choice",
    body: "If you do not agree, you cannot use this app. If anything is unclear, ask the player’s coach before you agree.",
  },
];

export const playerConsentText = (version: number, lang: Lang = "ja"): Section[] =>
  (lang === "en" && version === PLAYER_CONSENT_VERSION ? currentInEnglish : null) ??
  playerVersions[version] ?? playerVersions[PLAYER_CONSENT_VERSION]!;
