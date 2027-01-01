import type { Dictionary } from "./translate";

/**
 * 保護者・選手とログイン前の画面の英語。見出しは、画面に書いた日本語の文そのもの。
 * 日本語の文を変えたら、ここの見出しも合わせる（en.test.ts が、訳のない文を見つける）。
 * {name} などは差し込む言葉、{0} などは文の中の数字。コーチが書いた文章は訳さない
 */
export const en: Dictionary = {
  // 共通
  "ログイン中：{name}": "Logged in: {name}",
  "（{roles}）": " ({roles})",
  "{name}さん": "{name}",
  "{name}（{areas}）": "{name} ({areas})",
  使い方: "Guide",
  "保護者・選手": "Parent / Player",
  コーチ: "Coach",
  管理者: "Admin",
  管理: "Admin",
  画面の切り替え: "Switch view",
  最初の画面: "Home",
  "読み込み中…": "Loading…",
  画面を表示できませんでした: "This page could not be shown",
  "通信の状態を確認して、もう一度お試しください。": "Check your connection and try again.",
  もう一度読み込む: "Reload",
  ページが見つかりません: "Page not found",
  最初の画面へ戻る: "Back to home",
  使える画面がまだありません: "Nothing to show yet",
  "コーチまたは管理者から届いた招待リンクを、このブラウザで開いてください。":
    "Open the invitation link from your coach or admin in this browser.",
  "保存中…": "Saving…",
  "保存できませんでした。もう一度お試しください。": "Could not save. Please try again.",
  "保存できませんでした。時間をおいて、もう一度お試しください。":
    "Could not save. Please wait a moment and try again.",
  "完了できませんでした。もう一度お試しください。": "Could not finish. Please try again.",
  "通信できませんでした。入力は残っています。電波を確かめて、もう一度お試しください。":
    "No connection. What you entered is still here. Check your signal and try again.",
  "ログインし直してから、もう一度お試しください。": "Please log in again and try once more.",

  // ログイン・招待
  ログイン: "Log in",
  ログインする: "Log in",
  "ログイン中…": "Logging in…",
  ログアウト: "Log out",
  "ログアウトしますか？": "Log out?",
  "この端末には、アプリの通知が届かなくなります。もう一度使うには、メールアドレスとパスワードが必要です。":
    "This device will stop getting app notifications. You will need your email and password to log in again.",
  ログアウトする: "Log out now",
  "ログアウト中…": "Logging out…",
  このまま使う: "Stay logged in",
  メールアドレス: "Email",
  パスワード: "Password",
  新しいパスワード: "New password",
  "{0}文字以上": "At least {0} characters",
  お名前: "Your name",
  "パスワードを変更しました。新しいパスワードでログインしてください。":
    "Your password was changed. Log in with the new one.",
  "はじめての方は、届いた招待リンクから登録してください。パスワードを忘れた方は、担当コーチに再設定リンクを依頼してください。":
    "First time here? Sign up from the invitation link you received. Forgot your password? Ask your coach for a reset link.",
  "メールアドレスまたはパスワードが一致しません。": "The email or password does not match.",
  "ログインの回数が多すぎます。数分待ってから、もう一度お試しください。":
    "Too many login attempts. Wait a few minutes and try again.",
  "処理できませんでした。時間をおいて、もう一度お試しください。":
    "Something went wrong. Please wait a moment and try again.",
  "登録中…": "Signing up…",
  アカウントを作成する: "Create account",
  "すでにアカウントがある方は、": "Already have an account? ",
  ログインして受け取る: "Log in to accept",
  "{name}さんとしてログイン中です。このアカウントで招待を受け取りますか？":
    "You are logged in as {name}. Accept the invitation with this account?",
  これは保護者用のリンクです: "This link is for a parent",
  "ログイン中のアカウントは、コーチまたは管理者です。保護者に送るリンクなら、ここでは受け取らず、そのまま保護者へ送ってください。受け取るとリンクは使用済みになります。":
    "You are logged in as a coach or admin. If this link is meant for a parent, do not accept it here. Send it to them instead. Accepting uses up the link.",
  "自分の子どもの場合は、このまま受け取れます。":
    "If this is for your own child, you can accept it.",
  "処理中…": "Working…",
  招待を受け取る: "Accept invitation",
  別の人なのでログアウトする: "Not you? Log out",
  パスワードを変更する: "Change password",
  このリンクは使えません: "This link does not work",
  "使用済みか、期限が切れています。送ってくれた人に、新しいリンクの発行を依頼してください。":
    "It was already used or has expired. Ask the person who sent it for a new link.",
  "このリンクは使えません。送ってくれた人に、新しいリンクを依頼してください。":
    "This link does not work. Ask the person who sent it for a new one.",
  "登録済みのメールアドレスです。下の「ログインして受け取る」へ進んでください。":
    "This email is already registered. Use “Log in to accept” below.",
  "変更できませんでした。新しいリンクを依頼して、もう一度お試しください。":
    "Could not change your password. Ask for a new link and try again.",
  "管理者・コーチとして登録": "Sign up as admin and coach",
  コーチとして登録: "Sign up as a coach",
  保護者として登録: "Sign up as a parent",
  パスワードの変更: "Change password",
  "お名前を入力してください。": "Enter your name.",
  "お名前は{0}文字以内にしてください。": "Keep your name to {0} characters or fewer.",
  "メールアドレスを「name@example.com」の形で入力してください。":
    "Enter an email address like name@example.com.",
  "パスワードは{0}文字以上にしてください。": "Use at least {0} characters for the password.",
  "パスワードが長すぎます。": "This password is too long.",

  // 同意
  はじめに読んでください: "Please read this first",
  "{name}さんの情報を登録する前に、保護者の同意が必要です。次の説明を読んでください。":
    "We need a parent’s consent before storing information about {name}. Please read the following.",
  "説明文 第{version}版": "Explanation, version {version} (English translation)",
  "{name}さんの保護者として説明を読み、情報の登録と利用に同意します":
    "As the parent or guardian of {name}, I have read this and agree to the storage and use of this information",
  同意する: "I agree",

  // 保護者・選手の画面
  選手がまだ登録されていません: "No player yet",
  "コーチから届いた招待リンクを開いてください。": "Open the invitation link from your coach.",
  "{name}さんの練習": "{name}’s practice",
  選手の切り替え: "Switch player",
  ページの切り替え: "Pages",
  練習: "Practice",
  これまで: "History",
  動画: "Videos",
  連絡: "Messages",
  情報: "Profile",
  "指導は終了しました。動画は消去し、その他の情報は終了から1年後に消えます。":
    "Coaching has ended. Videos were deleted. All other information will be deleted one year after the end.",
  プロフィールを入力してください: "Please fill in the profile",
  "身長や球速などを入れると、コーチが練習メニューを選びやすくなります。":
    "Height, pitch speed and so on help your coach choose the right drills.",
  プロフィールを入力する: "Fill in profile",
  "練習メニューや連絡が届いたら、スマホに通知できます。":
    "Your phone can notify you when drills or messages arrive.",
  現在の球速: "Current pitch speed",
  目標: "Target",
  コーチから連絡が届いています: "New messages from your coach",
  "{name}さんの連絡を読む": "Read message from {name}",
  コーチから返信が届いています: "Your coach replied",
  "{name}の返信を読む": "Read reply: {name}",
  いまの練習メニュー: "Current practice plan",
  今日まで: "Last day",
  残り1日: "1 day left",
  "残り{0}日": "{0} days left",
  コーチから: "From your coach",
  いまの練習メニューはありません: "No practice plan right now",
  "コーチから届くと、ここに表示されます。": "It will appear here when your coach sends one.",
  配信予定: "Coming up",
  "{date}から、新しいメニューが{count}つ始まります。": "New plan from {date} (drills: {count})",
  練習メニュー: "Drill",
  "このメニューは、いま表示できません": "This drill is not available now",
  "まだ始まっていないか、コーチが配信を取り消した可能性があります。":
    "It may not have started yet, or your coach may have canceled it.",
  "何のための練習？": "What is it for?",
  やり方: "How to do it",
  送った動画とコーチの返信: "Your videos and coach’s replies",
  "過去の配信はまだありません。": "No past practice plans yet.",
  コーチのコメント: "Coach’s comment",
  "コーチ：{name}": "Coach: {name}",
  ピッチング: "Pitching",
  体づくり: "Conditioning",
  バッティング: "Batting",
  守備: "Fielding",

  // 動画
  "動画は「練習」のメニューから送れます。ドリルごとに、最新と前回の2本が残ります。":
    "Send videos from a drill under “Practice”. For each drill, the latest and previous videos are kept.",
  "{name}さんの動画": "{name}’s videos",
  "提出された動画はまだありません。": "No videos yet.",
  最新: "Latest",
  前回: "Previous",
  以前: "Earlier",
  "{label}の動画": "{label} video",
  "{name}の動画": "Video: {name}",
  "動画を読み込めませんでした。": "Could not load the video.",
  "{date}に提出": "Sent {date}",
  "コーチの返信を待っています。": "Waiting for your coach’s reply.",
  "返信はありません。": "No reply.",
  新しい返信: "New reply",
  確認済み: "Reviewed",
  返信待ち: "Waiting",
  "最後の提出：{date}": "Last sent: {date}",
  この動画を消す: "Delete this video",
  "{label}の動画を消しますか？": "Delete this video ({label})?",
  "元に戻すことはできません。": "This cannot be undone.",
  "元に戻すことはできません。コーチの返信は残ります。":
    "This cannot be undone. Your coach’s reply will be kept.",
  消す: "Delete",
  残す: "Keep",
  "再生できませんでした。": "Could not play the video.",
  "画面を読み込み直してください。それでも見られないときは、動画を直接開いてください。":
    "Reload the page. If it still does not play, open the video directly.",
  動画を直接開く: "Open the video",
  練習動画を送る: "Send a practice video",
  "動画を送りました。コーチの返信を待ちましょう。": "Video sent. Your coach will reply soon.",
  "{seconds}秒以内で、体全体がうつるように撮ってください。":
    "Keep it within {seconds} seconds and show the whole body.",
  "残るのは最新と前回の2本です。送ると、{date}の動画は消えます（コーチの返信は残ります）。":
    "Only the latest and previous videos are kept. Sending this deletes the one from {date} (your coach’s reply is kept).",
  送る動画の確認: "Video to send",
  送信の進み具合: "Upload progress",
  準備の進み具合: "Preparation progress",
  "送信中… {percent}%（この画面を開いたままにしてください）":
    "Sending… {percent}% (keep this page open)",
  "動画を小さくしています… {percent}%（この画面を開いたままにしてください）":
    "Making the video smaller… {percent}% (keep this page open)",
  この動画を送る: "Send this video",
  "準備中…": "Getting ready…",
  "確認中…": "Checking…",
  別の動画にする: "Choose another video",
  "動画を撮る・選ぶ": "Record or choose a video",
  "送信できませんでした。電波のよい場所で、もう一度「送る」を押してください。":
    "Could not send. Move to a place with a good signal and press “Send this video” again.",
  "送信できませんでした。電波のよい場所で、もう一度お試しください。":
    "Could not send. Move to a place with a good signal and try again.",
  "このメニューの期間が終わったか、配信が取り消されたため、送れません。":
    "This plan has ended or was canceled, so the video cannot be sent.",
  "この形式は送れません。スマートフォンで撮った動画を選んでください。":
    "This file type cannot be sent. Choose a video recorded on your phone.",
  "動画の中身が空です。別の動画を選んでください。": "This video is empty. Choose another one.",
  "動画が大きすぎます（{0}MBまで）。短く切るか、カメラの画質を下げて撮り直してください。":
    "This video is too large (limit {0} MB). Trim it, or record again at a lower quality.",
  "この動画を読み取れませんでした。撮り直すか、別の動画を選んでください。":
    "Could not read this video. Record it again or choose another one.",
  "動画が{0}秒あります。{1}秒以内に短くしてください。":
    "This video is {0} seconds long. Shorten it to {1} seconds or less.",
  動画を見る: "Watch the video",
  "{service}の動画を見る": "Watch the {service} video",
  "（{time}）": " ({time})",
  "見る場面：{time}": "Part to watch: {time}",
  もう一度最初から見る: "Watch again from the start",
  "ここで再生できないときは、": "Not playing here? ",
  "{service}で開く": "Open in {service}",

  // 連絡
  連絡できるコーチがいません: "There is no coach to message",
  "指導が終了したため、連絡は送れません。": "Coaching has ended, so messages cannot be sent.",
  "担当が変わったため、このコーチには送れません。":
    "This coach is no longer assigned, so messages cannot be sent.",
  以前の担当コーチ: "Former coach",
  コーチの切り替え: "Switch coach",
  "未読{unread}": "{unread} new",
  "{name}さんとの連絡": "Messages with {name}",
  "見られるのは、このコーチ、保護者・選手、管理者です。送った後は、直したり消したりできません。":
    "Only this coach, the player’s family and admins can see these. Sent messages cannot be edited or deleted.",
  以前の連絡を見る: "See earlier messages",
  連絡はまだありません: "No messages yet",
  "下の欄に書いて送ってください。": "Write one in the box below.",
  "{to}への連絡": "Message to {to}",
  "送信中…": "Sending…",
  連絡を送る: "Send message",
  "連絡を送りました。": "Message sent.",
  "連絡の内容を入力してください。": "Enter a message.",
  "連絡は{0}文字以内にしてください。": "Keep the message to {0} characters or fewer.",
  "送れませんでした。担当コーチが変わったか、指導が終了した可能性があります。":
    "Could not send. The coach may have changed, or coaching may have ended.",
  "送れませんでした。もう一度お試しください。": "Could not send. Please try again.",

  // 情報
  いま取り組む課題: "What to work on",
  "登録された課題はありません。": "Nothing registered.",
  技術系: "Technique",
  身体系: "Physical",
  プロフィール: "Profile",
  プロフィールを編集する: "Edit profile",
  "まだ入力されていません。": "Not filled in yet.",
  プロフィール未入力: "Profile not filled in",
  "{name}さんの編集": "Edit {name}",
  変更を保存する: "Save changes",
  保存せずに戻る: "Back without saving",
  "「怪我・痛み」以外は、すべて入力してください。": "Fill in everything except “Injuries or pain”.",
  氏名: "Name",
  ポジション: "Position",
  "ポジション（複数選べます）": "Position (choose one or more)",
  投手: "Pitcher",
  捕手: "Catcher",
  一塁手: "First base",
  二塁手: "Second base",
  三塁手: "Third base",
  遊撃手: "Shortstop",
  外野手: "Outfield",
  投打: "Throws / Bats",
  投げる手: "Throws",
  右投げ: "Throws right",
  左投げ: "Throws left",
  打席: "Bats",
  右打ち: "Bats right",
  左打ち: "Bats left",
  両打ち: "Switch hitter",
  身長: "Height",
  体重: "Weight",
  目標球速: "Target pitch speed",
  "身長（cm）": "Height (cm)",
  "体重（kg）": "Weight (kg)",
  "現在の球速（km/h）": "Current pitch speed (km/h)",
  "目標球速（km/h）": "Target pitch speed (km/h)",
  "怪我・痛み": "Injuries or pain",
  "怪我・痛み（任意）": "Injuries or pain (optional)",
  なし: "None",
  担当コーチ: "Coach",
  "氏名を入力してください。": "Enter the name.",
  "氏名は{0}文字以内にしてください。": "Keep the name to {0} characters or fewer.",
  "ポジションを1つ以上選んでください。": "Choose at least one position.",
  "投げる手を選んでください。": "Choose the throwing hand.",
  "打席を選んでください。": "Choose the batting side.",
  "{0}文字以内にしてください。": "Keep this to {0} characters or fewer.",
  "身長を入力してください。": "Enter the height.",
  "体重を入力してください。": "Enter the weight.",
  "現在の球速を入力してください。": "Enter the current pitch speed.",
  "目標球速を入力してください。": "Enter the target pitch speed.",
  "身長は{0}〜{1}cmの数字で入力してください。": "Enter a height from {0} to {1} cm.",
  "体重は{0}〜{1}kgの数字で入力してください。": "Enter a weight from {0} to {1} kg.",
  "現在の球速は{0}〜{1}km/hの数字で入力してください。":
    "Enter a current pitch speed from {0} to {1} km/h.",
  "目標球速は{0}〜{1}km/hの数字で入力してください。":
    "Enter a target pitch speed from {0} to {1} km/h.",

  // 球速と体重
  球速と体重の記録: "Pitch speed and weight",
  球速: "Pitch speed",
  "球速（km/h）": "Pitch speed (km/h)",
  "最初の記録から {change} km/h": "{change} km/h since the first record",
  "最初の記録から {change} kg": "{change} kg since the first record",
  "球速の目標 {target} km/h": "Target pitch speed {target} km/h",
  グラフの記録: "Records in the chart",
  "{date}：球速 {speed} km/h、体重 {weight} kg":
    "{date}: pitch speed {speed} km/h, weight {weight} kg",
  "2本の線が同じ向きに動くほど、球速と体重が一緒に変わっています。傾きは、変化の割合です。":
    "When the two lines move the same way, pitch speed and weight are changing together. The slope shows the rate of change.",
  "別の日にもう一度記録すると、線でつながります。":
    "Add a record on another day to connect the points.",
  "すべての記録を見る（{count}件）": "See all records ({count})",
  日付: "Date",
  操作: "Actions",
  "{year}年": "{year}",
  今日の記録を付ける: "Add today’s record",
  "同じ日にもう一度付けると、上書きします。プロフィールの数字も変わります。":
    "Adding another record on the same day replaces it. The profile numbers change too.",
  記録する: "Save record",
  "記録しました。": "Saved.",
  "{date}の記録を消しますか？": "Delete the record for {date}?",
  "球速と体重の両方が消え、元に戻せません。プロフィールの数字は変わりません。":
    "Both pitch speed and weight will be deleted. This cannot be undone. The profile numbers stay the same.",
  記録を消す: "Delete record",

  // お知らせ
  お知らせ: "Notifications",
  "お知らせ（未読{count}件）": "Notifications ({count} unread)",
  新しいお知らせ: "New notifications",
  閉じる: "Close",
  見る: "Open",
  "ほかに{count}件のお知らせを見る": "See {count} more",
  "押すと、その画面が開きます。30日たつと消えます。":
    "Tap an item to open it. Items disappear after 30 days.",
  お知らせはありません: "No notifications",
  "配信や連絡が届くと、ここに表示されます。": "New plans and messages will appear here.",
  未読: "Unread",
  すべて既読にする: "Mark all as read",

  // 届く通知の文
  "{name}コーチから": "From Coach {name}",
  "{name}さん：{text}": "{name}: {text}",
  "メニューの配信がありました。{date}から始まります。":
    "A new practice plan has arrived. It starts on {date}.",
  "メニューの配信がありました。確認してください。":
    "A new practice plan has arrived. Please take a look.",
  "練習動画に返信がありました。": "There is a reply to your practice video.",
  "新しい連絡があります。": "You have a new message.",
  "この端末で通知を受け取れます。": "This device can now get notifications.",
  "BASE ONEとつながりました。これから、通知をLINEでもお届けします。":
    "Connected to BASE ONE. You will now get notifications on LINE too.",

  // 通知の設定
  通知の設定: "Notification settings",
  通知の案内: "About notifications",
  通知を受け取る: "Turn on notifications",
  あとで: "Later",
  知らせること: "What you will be told about",
  担当選手の練習動画が送信されたとき: "When your player sends a practice video",
  担当選手から連絡が届いたとき: "When your player sends a message",
  コーチから練習メニューが届いたとき: "When your coach sends a practice plan",
  練習動画に返信があったとき: "When your coach replies to a video",
  コーチから連絡が届いたとき: "When your coach sends a message",
  "選手やコーチの名前が、ロック中の画面にも出ます。出したくないときは、スマホの設定で変えられます。":
    "Player and coach names also appear on the lock screen. You can change this in your phone’s settings.",
  "アプリの通知の設定は端末ごとです。ログアウトすると、その端末には届かなくなります。":
    "App notifications are set for each device. They stop on a device when you log out.",
  "この画面では、通知を受け取れません。": "Notifications do not work on this screen.",
  "スマホでは、先に「ホーム画面に追加」をしてください。追加したアイコンから開くと、設定できます（iPhoneはiOS 16.4以降）。":
    "On a phone, first add this app to your home screen. Then open it from the new icon to set this up (iPhone needs iOS 16.4 or later).",
  追加のしかたを見る: "See how to add it",
  "この端末で通知を受け取っています。": "Notifications are on for this device.",
  "この端末では通知を受け取っていません。": "Notifications are off for this device.",
  "設定中…": "Setting up…",
  この端末の通知を止める: "Turn off on this device",
  "押すと、スマホが許可を求めます。「許可」を選んでください。":
    "Your phone will ask for permission. Choose “Allow”.",
  "設定できませんでした。電波を確かめて、もう一度お試しください。":
    "Could not set this up. Check your signal and try again.",
  "通知が許可されていません。スマホの設定で、このアプリ（またはブラウザー）の通知を許可してください。":
    "Notifications are blocked. Allow them for this app (or browser) in your phone’s settings.",
  LINEでも通知を受け取っています: "You also get notifications on LINE",
  LINEの通知を止める: "Turn off LINE notifications",
  LINEでも受け取る: "Get them on LINE too",
  "スマホで操作してください。通知の文（選手とコーチの名前と用件）が、LINEにも送られます。":
    "Do this on your phone. The notification text (player and coach names and the subject) will also be sent to LINE.",
  公式LINEを友だちに追加する: "Add our official LINE account as a friend",
  友だちに追加する: "Add friend",
  "この画面に戻って下のボタンを押し、入っている文をそのまま送る":
    "Come back here, press the button below, and send the text as it is (it is in Japanese)",
  LINEを開いて送る: "Open LINE and send",
  "「つながりました」と返事が届けば完了です": "You are done when the reply says “Connected”",
  "文は1時間だけ使えます。ほかの人には送らないでください。":
    "The text works for one hour. Do not send it to anyone else.",
  "いまはLINEにつながりません。時間をおいて、もう一度開いてください。":
    "LINE is not available right now. Please come back later.",

  // 使い方の画面
  "知りたいことを押すと、手順が開きます。": "Tap a topic to see the steps.",
  はじめの設定: "Getting started",
  "手順{number}の画面": "Screen for step {number}",
  共有ボタンの絵: "Share button",
  "︙ボタンの絵": "︙ button",
};

/** 使い方の手順。サーバーで訳すので、端末には送らない */
export const enLong: Dictionary = {
  "ホーム画面に追加する（iPhone）": "Add to your home screen (iPhone)",
  "追加した後の初回は、もう一度ログインが必要なことがあります。":
    "You may need to log in again the first time you open it.",
  "Safariで、このアプリを開きます。": "Open this app in Safari.",
  "共有ボタン（四角から上向きの矢印）を押します。見当たらないときは、先に「…」を押します。":
    "Press the Share button (a square with an arrow pointing up). If you cannot see it, press “…” first.",
  "一覧を下へ動かし、「ホーム画面に追加」を押します。":
    "Scroll down the list and press “Add to Home Screen”.",
  "右上の「追加」を押します。ホーム画面のアイコンから開けます。":
    "Press “Add” at the top right. You can now open the app from its icon.",
  "ホーム画面に追加する（Android）": "Add to your home screen (Android)",
  "Chromeで、このアプリを開きます。": "Open this app in Chrome.",
  "右上の「︙」を押します。": "Press “︙” at the top right.",
  "「ホーム画面に追加」を押し、「インストール」か「追加」を選びます。":
    "Press “Add to Home screen”, then choose “Install” or “Add”.",
  届いたお知らせを探す: "Find your notifications",
  "新しいお知らせがあると、画面の下に出ます。押すと、その内容の画面が開きます。":
    "New notifications appear at the bottom of the screen. Tap one to open it.",
  "閉じたお知らせは、画面の上のベルの印から見られます。数字は、まだ見ていない件数です。":
    "Press the bell at the top to see ones you closed. The number shows how many are unread.",
  "先に「ホーム画面に追加する」をしてください。設定は端末ごとです。":
    "Add the app to your home screen first. This is set for each device.",
  "ホーム画面のアイコンから開き、画面の一番下にある「通知の設定」を押します。":
    "Open the app from its icon and press “Notification settings” at the very bottom.",
  "「通知を受け取る」を押し、スマホの確認で「許可」を選びます。":
    "Press “Turn on notifications” and choose “Allow” when your phone asks.",
  "「この端末で通知を受け取れます。」と通知が届けば完了です。":
    "You are done when you get “This device can now get notifications.”",
  LINEでも通知を受け取る: "Get notifications on LINE too",
  "アプリの通知とは別に、受け取りたい人だけが設定します。スマホで操作してください。":
    "This is optional and separate from app notifications. Do this on your phone.",
  "画面の一番下にある「通知の設定」を開き、「友だちに追加する」を押して追加します。":
    "Open “Notification settings” at the very bottom and press “Add friend”.",
  "アプリに戻り、「LINEを開いて送る」を押して、入っている文をそのまま送ります。":
    "Return to the app, press “Open LINE and send”, and send the text as it is.",
  "「つながりました」とLINEに返事が届けば完了です。":
    "You are done when LINE replies that you are connected.",
  パスワードを忘れたとき: "If you forget your password",
  "保護者は担当コーチへ、コーチは管理者へ、再設定リンクを頼みます。":
    "Parents ask their coach for a reset link. Coaches ask an admin.",
  "届いたリンクを開き、新しいパスワードを入力して変更します。":
    "Open the link you receive and enter a new password.",
  今日の練習を見る: "See today’s practice",
  "「練習」で、練習メニューの名前を押します。": "Under “Practice”, press the name of a drill.",
  "何のための練習かと、やり方を読んで練習します。":
    "Read what it is for and how to do it, then practice.",
  練習の動画を送る: "Send a practice video",
  "練習メニューを開き、「動画を撮る・選ぶ」を押します。":
    "Open a drill and press “Record or choose a video”.",
  "動画を確かめて、「この動画を送る」を押します。": "Check the video and press “Send this video”.",
  "10秒以内の動画を送れます。メニューごとに、最新と前回の2本が残ります。":
    "Videos can be up to 10 seconds. For each drill, the latest and previous videos are kept.",
  コーチの返信を読む: "Read your coach’s reply",
  "返信が届くと「練習」の上に出ます。「〜の返信を読む」を押します。":
    "Replies appear at the top of “Practice”. Press “Read reply: …”.",
  "動画の下に、コーチの返信が出ます。": "The reply is shown below the video.",
  コーチに連絡する: "Message your coach",
  "連絡は、そのコーチと管理者だけが見られます。送った後は直せません。":
    "Only that coach and admins can see your messages. They cannot be edited after sending.",
  "「連絡」を開きます。コーチが2人以上いるときは、上で相手を選びます。":
    "Open “Messages”. If you have more than one coach, choose one at the top.",
  "下の欄に書いて、「連絡を送る」を押します。": "Write in the box below and press “Send message”.",
  球速と体重を記録する: "Record pitch speed and weight",
  "コーチも記録できます。同じ日にもう一度付けると、上書きします。":
    "Your coach can add records too. Another record on the same day replaces the first one.",
  "「練習」の下の方にある「今日の記録を付ける」を押します。":
    "Press “Add today’s record” near the bottom of “Practice”.",
  "球速と体重を入れて、「記録する」を押します。グラフに出ます。":
    "Enter the pitch speed and weight and press “Save record”. They appear in the chart.",
  身長や球速を直す: "Update height, pitch speed and more",
  "「情報」を開き、「プロフィールを編集する」を押します。":
    "Open “Profile” and press “Edit profile”.",
  "数字を直して、「変更を保存する」を押します。": "Change the numbers and press “Save changes”.",
};
