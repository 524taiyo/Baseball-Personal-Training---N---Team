import type { Dictionary } from "./translate";

/**
 * 画面の英語。保護者・選手とログイン前の画面の分と、どの画面でも使う分。見出しは、画面に書いた日本語の文そのもの。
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
  練習メニュー: "Drills",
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
    "This cannot be undone. The coach’s reply will be kept.",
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

/** コーチと管理者の画面だけで使う文。保護者・選手の端末には送らない */
export const enStaff: Dictionary = {
  // 利用者・選手（管理者）
  保護者: "Parent",
  "利用者・選手": "Users & players",
  選手: "Players",
  同意待ちの選手: "Waiting for consent",
  利用者: "Users",
  "選手の情報をすべて消しました。": "All information about the player was deleted.",
  "選手（{count}人）": "Players ({count})",
  選手を登録する: "Add a player",
  選手はまだいません: "No players yet",
  "登録すると、ここに表示されます。": "They appear here once added.",
  保護者の同意待ち: "Waiting for parent consent",
  コーチの招待: "Invite a coach",
  コーチの招待リンクを発行する: "Create a coach invitation link",
  コーチに送るリンク: "Link to send to the coach",
  "利用者（{count}人）": "Users ({count})",
  権限なし: "No role",
  パスワード再設定リンクを発行する: "Create a password reset link",
  "{name}さんに送るリンク": "Link to send to {name}",
  "見るだけの画面です。開いても既読にはなりません。":
    "You can only read here. Opening this does not mark messages as read.",
  "保護者の同意待ちです。": "Waiting for parent consent.",
  課題: "Focus points",
  "配信中・配信予定": "Current and upcoming plans",
  "配信はありません。": "No plans.",
  提出された動画: "Submitted videos",
  コーチとの連絡: "Messages with coaches",
  "連絡はありません。": "No messages.",
  過去の配信: "Past plans",
  過去の配信を開く: "Show past plans",
  "まだ登録されていません。": "Not signed up yet.",
  保護者の招待リンクを発行する: "Create a parent invitation link",
  "{name}さんの保護者に送るリンク": "Link to send to {name}’s parent",
  情報の削除: "Delete information",
  "保護者から削除を頼まれたときに使います。指導が終わっただけなら、担当コーチの「指導を終了する」を使ってください。":
    "Use this when a parent asks for deletion. If coaching has simply ended, the coach should use “End coaching” instead.",
  選手の登録: "Add a player",
  コーチがまだいません: "No coaches yet",
  "先にコーチを招待してください。": "Invite a coach first.",
  "分野：{areas}": "Areas: {areas}",
  担当から外す: "Remove coach",
  "{name}さんを担当から外しますか？": "Remove {name} as a coach?",
  "{name}さんの情報を見られなくなります。配信中のメニューは残り、ほかの担当コーチが取り消せます。":
    "They will no longer see {name}’s information. Current plans stay, and the other coaches can cancel them.",
  やめる: "Cancel",
  "担当は1人以上必要です。交代するときは、先に新しい担当を追加してください。":
    "At least one coach is needed. To replace a coach, add the new one first.",
  追加するコーチ: "Coach to add",
  担当する分野: "Areas to coach",
  担当に追加する: "Add coach",
  "{name}さんを担当に追加しますか？": "Add {name} as a coach?",
  "配信できるのは「{areas}」のメニューです。{name}さんのプロフィールや動画などは、すべて見られるようになります。":
    "They can send drills in these areas: {areas}. They will see all of {name}’s information, including the profile and videos.",
  追加する: "Add",
  "追加できるコーチは、ほかにいません。": "There are no other coaches to add.",
  分野を変える: "Change areas",
  "{name}さんの分野": "Areas for {name}",
  分野を保存する: "Save areas",
  "{name}さんの分野を変えますか？": "Change the areas for {name}?",
  "これから配信できるのは「{areas}」のメニューです。配信済みのメニューは、そのまま残ります。":
    "From now on they can send drills in these areas: {areas}. Plans already sent stay as they are.",
  変える: "Change",
  "1つ以上選ぶと、保存できます。": "Choose at least one to save.",
  この選手の情報をすべて消す: "Delete all information about this player",
  "{name}さんの情報をすべて消しますか？": "Delete all information about {name}?",
  "動画・プロフィール・課題・配信・返信・記録がすぐに消えます。ほかに選手のいない保護者のアカウントも消えます。元に戻すことはできません。":
    "Videos, the profile, focus points, plans, replies and records are deleted right away. Accounts of parents with no other player are deleted too. This cannot be undone.",
  すべて消す: "Delete everything",

  // 担当選手（コーチ）
  同意待ち: "Waiting for consent",
  "{date}から": "From {date}",
  配信なし: "No plan",
  担当選手: "My players",
  未確認の動画: "Videos to review",
  配信なしの選手: "Without a plan",
  "練習動画や連絡が届いたら、スマホに通知できます。":
    "Your phone can notify you when videos or messages arrive.",
  新しい連絡: "New messages",
  読む: "Read",
  返信を待っている動画: "Videos waiting for your reply",
  担当選手はまだいません: "No players yet",
  "「選手を登録する」から、最初の選手を登録してください。":
    "Press “Add a player” to add your first player.",
  指導を終了した選手: "Players whose coaching has ended",
  プロフィールの編集: "Edit profile",
  名前を直す: "Edit name",
  指導の終了: "End of coaching",
  "ほかにも担当コーチがいるため、指導を終了できません。自分だけ担当を外れるときは、管理者に伝えてください。":
    "This player has other coaches, so you cannot end coaching. To step down yourself, please tell an admin.",
  "保護者が登録して同意すると、連絡を送れます。":
    "You can send messages once a parent has signed up and agreed.",
  "{name}さんの保護者・選手": "{name}’s family",
  "{name}さんに練習メニューを配信しました。": "The practice plan was sent to {name}.",
  "配信を取り消しました。": "The plan was canceled.",
  保護者の同意待ちです: "Waiting for parent consent",
  "下の招待リンクを発行し、保護者に送る":
    "Create the invitation link below and send it to the parent",
  "保護者が登録し、説明を読んで同意する": "The parent signs up, reads the explanation and agrees",
  "プロフィール・課題・練習メニューを登録できるようになる":
    "You can then add the profile, focus points and practice plans",
  練習メニューを作成する: "Create a practice plan",
  配信中のメニュー: "Current plan",
  "配信中のメニューはありません。": "No current plan.",
  配信予定のメニュー: "Upcoming plans",
  過去の配信を見る: "See past plans",
  次の未確認の動画を見る: "Next video to review",
  選手の画面の切り替え: "Player pages",
  指導を終了しています: "Coaching has ended",
  "{date}に終了しました。": "Ended {date}. ",
  "動画の一部が、まだ消えていません。下のボタンでもう一度消してください。":
    "Some videos have not been deleted yet. Press the button below to delete them again.",
  "動画は消去済みです。その他の情報は、終了から1年後に自動で消えます。":
    "Videos have been deleted. All other information will be deleted automatically one year after the end.",
  指導を終了する: "End coaching",
  "{name}さんの指導を終了しますか？": "End coaching for {name}?",
  "動画はすぐに消え、元に戻せません。プロフィール・配信・返信などは1年後に自動で消えます。1年以内なら指導を再開できます。":
    "Videos are deleted right away and cannot be restored. The profile, plans and replies are deleted automatically after one year. You can resume coaching within that year.",
  終了して動画を消す: "End and delete videos",
  続ける: "Keep coaching",
  動画をもう一度消す: "Delete videos again",
  指導を再開する: "Resume coaching",
  "登録できるのは名前だけです。身長・球速・怪我などは、保護者が同意した後に入力します。":
    "Only the name can be added now. Height, pitch speed, injuries and so on are added after a parent agrees.",
  "担当する分野（複数選べます）": "Areas to coach (choose one or more)",
  "取り消した配信（保護者には表示されません）": "Canceled plan (not shown to parents)",
  "{label}への返信": "Reply to: {label}",
  返信を直して送る: "Update reply",
  返信を送る: "Send reply",
  "返信を送りました。": "Reply sent.",
  "未確認{waiting}件": "{waiting} to review",

  // 課題
  "保護者と選手にも表示されます（タグはコーチと管理者だけに表示）。":
    "Parents and players can see these too (tags are shown only to coaches and admins).",
  "タグ：{list}": "Tags: {list}",
  この課題に合うメニューを探す: "Find drills for this",
  "編集・タグ付け": "Edit and tag",
  この課題を削除する: "Delete this focus point",
  "この課題を削除しますか？": "Delete this focus point?",
  "「{description}」を削除します。元に戻すことはできません。":
    "“{description}” will be deleted. This cannot be undone.",
  削除する: "Delete",
  新しい課題を書く: "Add a focus point",
  課題を編集: "Edit focus point",
  課題を追加: "New focus point",
  課題の内容: "What to work on",
  "例：上半身が早く開く": "Example: upper body opens too early",
  "タグ（任意）": "Tags (optional)",
  課題を保存する: "Save focus point",
  課題を追加する: "Add focus point",
  "保存しました。": "Saved.",

  // 配信
  練習メニューの作成: "Create a practice plan",
  "課題：{list}": "Focus points: {list}",
  ほかのコーチの配信: "Plans from other coaches",
  "練習が多くなりすぎないか、確かめてください。":
    "Check that the player is not getting too much practice.",
  "前回の{count}件を選び、コメントも入れました。開始日は{date}です。":
    "The drills from last time ({count}) and the comment are filled in. Start date: {date}.",
  "いま選べない{left}件は除きました。":
    " Drills that are not available now were left out ({left}).",
  "1. メニューを選ぶ": "1. Choose drills",
  前回と同じ内容にする: "Same as last time",
  "前回：{period}・{count}件": "Last time: {period} · {count} selected",
  タグで絞り込む: "Filter by tag",
  "タグ（どれか1つでも合うもの）": "Tags (match any)",
  分野: "Area",
  すべて: "All",
  "担当の分野：{areas}": "Your areas: {areas}",
  "{count}件のメニューを表示中": "Showing drills: {count}",
  "担当の分野に、使えるメニューがありません。": "There are no drills in your areas.",
  "条件に合うメニューがありません。": "No drills match.",
  メニューを登録する: "Add a drill",
  絞り込みをやめる: "Clear filters",
  "2. 期間を決める": "2. Choose the period",
  開始日: "Start date",
  長さ: "Length",
  "1週間": "1 week",
  "2週間": "2 weeks",
  "配信期間：": "Period: ",
  "3. コメントを書く（任意）": "3. Write a comment (optional)",
  "保護者と選手に表示されます。{0}文字まで。":
    "Parents and players will see this. Up to {0} characters.",
  件を選択中: " selected",
  "{area}{count}": "{area} {count}",
  "配信中…": "Sending…",
  "{name}さんに配信する": "Send to {name}",
  "目的とやり方・動画を見る": "See purpose, steps and video",
  目的とやり方を見る: "See purpose and steps",
  配信を取り消す: "Cancel plan",
  "この配信を取り消しますか？": "Cancel this plan?",
  "{period}のメニューが、保護者・選手の画面から消えます。元に戻すことはできません。":
    "The plan for {period} will disappear from the family’s screen. This cannot be undone.",
  取り消す: "Cancel plan",
  配信を続ける: "Keep plan",
  "練習メニューを1つ以上選んでください。": "Choose at least one drill.",
  "開始日を選んでください。": "Choose a start date.",
  "開始日は今日以降の日付を選んでください。": "Choose today or a later date.",
  "{period}の、自分の配信と重なっています。期間を変えるか、選手の画面で先に配信を取り消してください。":
    "This overlaps with your plan for {period}. Change the period, or cancel that plan on the player’s page first.",
  "コメントは{0}文字以内にしてください。": "Keep the comment to {0} characters or fewer.",
  "配信できませんでした。もう一度お試しください。": "Could not send the plan. Please try again.",
  "自分のほかの配信と期間が重なっています。期間を変えてください。":
    "This overlaps with another plan of yours. Change the period.",
  "配信できませんでした。選んだメニューが使えなくなったか、担当の分野が変わった可能性があります。画面を読み込み直してください。":
    "Could not send the plan. A drill may no longer be available, or your areas may have changed. Reload the page.",

  // AIと声
  課題の文章や声で探す: "Search by text or voice",
  課題からAIで探す: "Find drills with AI",
  "課題の文章を外部のAIへ送ります。登録済みの名前は自動で伏せますが、":
    "The text is sent to an outside AI service. Registered names are hidden automatically, but ",
  "愛称や学校名など、個人が分かることは書かないでください。":
    "do not write nicknames, school names or anything else that identifies a person.",
  登録済みの課題を使う: "Use a saved focus point",
  "例：投げるときに体が早く開いてしまう": "Example: opens up too early when throwing",
  "探しています…": "Searching…",
  AIで探す: "Search with AI",
  "AIがタグを{found}件選びました。合わないタグは下で外せます。":
    "AI chose tags ({found}). You can remove any that do not fit below.",
  "AIで探せませんでした。電波を確かめるか、下のタグから選んで探してください。":
    "AI search failed. Check your signal, or choose from the tags below.",
  "コーチだけが使えます。": "Only coaches can use this.",
  "課題を入力してください。": "Enter what to work on.",
  "課題は{0}文字以内にしてください。": "Keep this to {0} characters or fewer.",
  "タグの付いたメニューがまだありません。": "No drills have tags yet.",
  "AIは1日の上限まで使いました。明日また使えます。下のタグから選んで探せます。":
    "The daily AI limit has been reached. Try again tomorrow, or choose from the tags below.",
  "合うタグが見つかりませんでした。下のタグから選んで探せます。":
    "No matching tags were found. Choose from the tags below.",
  "AIで探せませんでした。少し待ってからもう一度押すか、下のタグから選んで探せます。":
    "AI search failed. Wait a moment and try again, or choose from the tags below.",
  "声を録音できませんでした。マイクに近づいて、もう一度話してください。":
    "No voice was recorded. Move closer to the microphone and try again.",
  "文字にできませんでした。電波を確かめるか、文字で入力してください。":
    "Could not turn your voice into text. Check your signal, or type instead.",
  話して入力: "Speak to type",
  "マイクを準備しています…": "Preparing the microphone…",
  止める: "Stop",
  "文字にしています…": "Turning voice into text…",
  "録音しています。": "Recording. ",
  "残り{left}秒": "{left} seconds left",
  "声をそのまま外部のAIへ送ります。": "Your voice is sent as it is to an outside AI service. ",
  "選手や保護者の名前を言わないでください。": "Do not say the names of players or parents. ",
  "1回30秒まで。": "Speak in English, up to 30 seconds at a time.",
  "マイクが許可されていません。ブラウザの設定でこのサイトのマイクを許可するか、文字で入力してください。":
    "The microphone is blocked. Allow it for this site in your browser settings, or type instead.",
  "マイクが見つかりません。文字で入力してください。":
    "No microphone was found. Please type instead.",
  "録音を始められませんでした。ほかのアプリがマイクを使っていないか確かめるか、文字で入力してください。":
    "Could not start recording. Check that no other app is using the microphone, or type instead.",
  "音声を読み取れませんでした。もう一度話してください。":
    "Could not read the audio. Please speak again.",
  "音声入力は1日の上限まで使いました。文字で入力してください。":
    "The daily voice input limit has been reached. Please type instead.",
  "声を聞き取れませんでした。マイクに近づいて、もう一度話してください。":
    "Could not hear you. Move closer to the microphone and try again.",
  "文字にできませんでした。もう一度話すか、文字で入力してください。":
    "Could not turn your voice into text. Speak again, or type instead.",

  // 招待リンク
  "リンクをコピーしました。": "Link copied.",
  "コピーできませんでした。リンクを長押しして選んでください。":
    "Could not copy. Press and hold the link to select it.",
  "発行中…": "Creating…",
  "{expires}まで、1回だけ使えます。送る相手を間違えないよう確認してください。":
    "Works once, until {expires}. Make sure you send it to the right person.",
  リンクをコピーする: "Copy link",
  "この人のリンクは発行できません。管理者に依頼してください。":
    "You cannot create a link for this person. Please ask an admin.",
  "リンクを発行できませんでした。もう一度お試しください。":
    "Could not create the link. Please try again.",

  // メニューと動画の一覧
  "{kind}の絞り込み": "Filter: {kind}",
  言葉で探す: "Search",
  "例：ゴロ捕球": "e.g. ground ball",
  "例：股関節": "e.g. hips",
  追加した人: "Added by",
  自分: "Me",
  ほかの人: "Others",
  タグ: "Tags",
  動画のサイト: "Video site",
  "{total}件中 {count}件を表示": "Showing {count} of {total}",
  "全{count}件": "{count} in total",
  "条件に合う{kind}がありません。": "No matches ({kind}).",
  "{kind}の一覧": "List: {kind}",
  ドリルなし: "No drills",
  "・自分が追加": " · Added by you",
  メニュー: "Drills",
  タグなし: "No tags",
  "動画：{time}（{title}）": "Video: {time} ({title})",
  全体: "Whole video",
  英語なし: "No English version",
  "メニューを保存しました。": "Drill saved.",
  使えるメニューがありません: "No drills yet",
  "「メニューを登録する」から登録すると、コーチが選べるようになります。":
    "Press “Add a drill”. Coaches can then choose it.",
  "使わないメニュー（{count}件）": "Drills not in use ({count})",
  使わないメニューの一覧: "Drills not in use",
  メニューの登録: "Add a drill",
  "ほかのコーチも使えます。配信できるのは、選手ごとに担当する分野だけです。":
    "Other coaches can use it too. You can send drills only in the areas you coach for each player.",
  "いまは使わないメニューです。新しい配信では選べません。":
    "This drill is not in use. It cannot be chosen for new plans.",
  "直せるのは、追加した人と管理者だけです。":
    "Only the person who added it and admins can edit it.",
  メニューの編集: "Edit drill",
  "変更は、配信済みの選手の画面にも反映されます。":
    "Changes also appear for players who already have this drill.",

  // メニューの入力
  メニュー名: "Drill name",
  "分野（複数選べます）": "Area (choose one or more)",
  目的: "Purpose",
  "「何のための練習？」として、選手に表示されます。": "Players see this under “What is it for?”.",
  "1行に1つずつ書くと、番号が付きます。": "Write one step per line. They will be numbered.",
  "タグ（任意・複数選べます）": "Tags (optional, choose any)",
  "動画（任意）": "Video (optional)",
  使う動画: "Video to use",
  動画なし: "No video",
  "動画を付けるには、先に「動画」画面でURLを登録してください。":
    "To attach a video, first add its URL on the videos page.",
  "{service}の動画は、指定した時間だけを再生できません。時間を入れると「見る場面」として表示します。全体を見せるときは空のままにします。":
    "{service} videos cannot play only the chosen part. If you enter times, they are shown as “Part to watch”. Leave them empty to show the whole video.",
  "開始（分:秒）": "Start (min:sec)",
  "終了（分:秒）": "End (min:sec)",
  確認用: "Preview",
  "開始と終了を正しく入れると、ここで再生して確かめられます。":
    "Enter a valid start and end to preview it here.",
  "英語（任意）": "English (optional)",
  "英語を選んだ保護者・選手に表示します。空のままなら、日本語で表示します。日本語を直したときは、英語も直してください。":
    "Shown to people who use the app in English. If left empty, the text above is shown. When you change the text above, update this too.",
  "英語にしています…": "Translating…",
  AIで英語を作り直す: "Redo the English with AI",
  AIで英語の下書きを作る: "Draft the English with AI",
  "メニューの文章を外部のAIに送ります。選手の名前は書かないでください。":
    "The drill text is sent to an outside AI service. Do not include player names.",
  "下書きを入れました。読んで直してから、保存してください。":
    "The draft is filled in. Read it, fix it, then save.",
  英語のメニュー名: "Drill name in English",
  英語の目的: "Purpose in English",
  "英語のやり方（1行に1つずつ）": "Steps in English (one per line)",
  "分野を1つ以上選んでください。": "Choose at least one area.",
  "メニュー名を入力してください。": "Enter the drill name.",
  "メニュー名は100文字以内にしてください。": "Keep the drill name to 100 characters or fewer.",
  "目的を入力してください。": "Enter the purpose.",
  "目的は500文字以内にしてください。": "Keep the purpose to 500 characters or fewer.",
  "やり方を入力してください。": "Enter how to do it.",
  "やり方は20行以内にしてください。": "Keep the steps to 20 lines or fewer.",
  "やり方は1行300文字以内にしてください。": "Keep each step to 300 characters or fewer.",
  "英語のメニュー名も入力してください。": "Enter the English drill name too.",
  "英語のメニュー名は{0}文字以内にしてください。":
    "Keep the English drill name to {0} characters or fewer.",
  "英語の目的も入力してください。": "Enter the English purpose too.",
  "英語の目的は{0}文字以内にしてください。": "Keep the English purpose to {0} characters or fewer.",
  "英語のやり方も入力してください。": "Enter the English steps too.",
  "英語のやり方は20行以内、1行900文字以内にしてください。":
    "Keep the English steps to 20 lines, with up to 900 characters each.",
  "「{0}:{1}」のように、分:秒で入力してください。": "Enter minutes:seconds, like {0}:{1}.",
  "終了は、開始より後の時間にしてください。": "The end must be later than the start.",
  "先に、メニュー名・目的・やり方を日本語で入力してください。":
    "First fill in the drill name, purpose and steps above.",
  "日本語の文章が長すぎます。短くしてから、もう一度押してください。":
    "The text above is too long. Shorten it and try again.",
  "AIは1日の上限まで使いました。明日また使うか、自分で入力してください。":
    "The daily AI limit has been reached. Try again tomorrow, or type it yourself.",
  "英語にできませんでした。少し待ってからもう一度押すか、自分で入力してください。":
    "Could not translate. Wait a moment and try again, or type it yourself.",
  "保存できませんでした。画面を読み込み直して、もう一度お試しください。":
    "Could not save. Reload the page and try again.",
  "同じ名前のメニューがあります（使わないメニューも含みます）。別の名前にしてください。":
    "A drill with this name already exists (including drills not in use). Use another name.",
  また使えるようにする: "Use this drill again",
  "「{name}」をまた使いますか？": "Use “{name}” again?",
  "コーチが新しい配信で選べるようになります。": "Coaches will be able to choose it for new plans.",
  使えるようにする: "Use again",
  そのままにする: "Leave as is",
  このメニューを使わない: "Stop using this drill",
  "「{name}」を使わないメニューにしますか？": "Stop using “{name}”?",
  "新しい配信では選べなくなります。配信済みの分は引き続き表示され、あとで元に戻せます。":
    "It cannot be chosen for new plans. Plans already sent still show it, and you can undo this later.",
  使わない: "Stop using",

  // 見本の動画
  見本の動画: "Sample videos",
  "ドリル{count}件：{list}": "Drills ({count}): {list}",
  動画を登録する: "Add a video",
  動画はまだありません: "No videos yet",
  "YouTube・Instagram・XのURLを登録すると、1本の動画から複数のドリルを作れます。":
    "Add a YouTube, Instagram or X URL. You can make several drills from one video.",
  動画の登録: "Add a video",
  "登録した動画は、ほかのコーチも使えます。": "Other coaches can use the videos you add.",
  "保存しました。続けてドリルを追加できます。": "Saved. You can now add drills.",
  "この動画のドリル（{count}件）": "Drills from this video ({count})",
  "・使わない": " · Not in use",
  この動画からドリルを追加する: "Add a drill from this video",
  動画の情報: "Video details",
  "URLを別の動画に変えたときは、各ドリルの時間も確認してください。":
    "If you change the URL to another video, check the times of each drill too.",
  動画の情報を保存する: "Save video details",
  "ドリルで使っているため削除できません。各ドリルの動画を変えると、削除できます。":
    "This video is used by drills and cannot be deleted. Change the video of each drill first.",
  "ほかの人のドリルでも使っているため、動画の情報を直せるのは管理者だけです。":
    "Other people’s drills use this video, so only admins can edit its details.",
  "動画の情報を直せるのは、追加した人と管理者だけです。":
    "Only the person who added the video and admins can edit its details.",
  動画のURL: "Video URL",
  "YouTube・Instagram・Xの「共有」でコピーしたURLを貼り付けます。InstagramとXは、公開中の投稿だけ使えます。":
    "Paste the URL copied from “Share” on YouTube, Instagram or X. Only public posts work for Instagram and X.",
  動画の名前: "Video name",
  "メニュー登録のときに見分けるための名前です。": "Helps you find it when adding a drill.",
  動画の種類: "Type of video",
  自分たちの動画: "Our own video",
  他の人の動画: "Someone else’s video",
  "指導で使ってよい動画か、利用条件を確認した":
    "I checked the terms and this video may be used for coaching",
  "投稿した人が削除や設定変更をすると、突然見られなくなることがあります。":
    "It may suddenly stop working if the owner deletes it or changes its settings.",
  "YouTube・Instagram・Xの、動画1本のURLを貼り付けてください。":
    "Paste the URL of one video from YouTube, Instagram or X.",
  "動画の名前を入力してください。": "Enter the video name.",
  "動画の名前は100文字以内にしてください。": "Keep the video name to 100 characters or fewer.",
  "動画の種類を選んでください。": "Choose the type of video.",
  "利用条件を確認してから、チェックを付けてください。": "Check the terms, then tick the box.",
  "この動画は登録済みです。動画の一覧から選んでください。":
    "This video has already been added. Choose it from the list.",
  この動画を削除する: "Delete this video from the app",
  "「{title}」を削除しますか？": "Delete “{title}”?",
  "アプリの登録だけを消します。元の動画は消えません。":
    "It is removed from this app only. The original video is not deleted.",

  // タグ
  "メニューと選手の課題に付けて、合う練習を探すための言葉です。":
    "Words you attach to drills and focus points to find matching practice.",
  タグはまだありません: "No tags yet",
  "タグはまだありません。": "No tags yet.",
  自分が追加したタグ: "Tags you added",
  "自分が追加したタグ（{count}件）": "Tags you added ({count})",
  ほかの人が追加したタグ: "Tags added by others",
  "ほかの人が追加したタグ（{count}件）": "Tags added by others ({count})",
  "メニューや課題に付けられます。名前を直せるのは、追加した人と管理者だけです。":
    "You can attach these to drills and focus points. Only the person who added a tag and admins can rename it.",
  新しい名前: "New name",
  タグを追加: "Add a tag",
  "AI検索のとき、タグの名前は外部のAIに送られます。選手の名前は入れないでください。":
    "Tag names are sent to an outside AI service when you use AI search. Do not include player names.",
  変更する: "Rename",
  "メニュー{menus}件・担当選手の課題{issues}件":
    "Drills: {menus} · Your players’ focus points: {issues}",
  "メニュー{menus}件・課題{issues}件": "Drills: {menus} · Focus points: {issues}",
  "名前を変えると、付けてあるメニューと課題すべてに反映されます。削除は管理者に頼んでください。":
    "Renaming changes it on every drill and focus point. Ask an admin to delete a tag.",
  このタグを削除する: "Delete this tag",
  "「{name}」を削除しますか？": "Delete “{name}”?",
  "{usage}から、このタグが外れます。メニューと課題は残ります。元に戻すことはできません。":
    "The tag will be removed ({usage}). The drills and focus points stay. This cannot be undone.",
  "どこにも使われていないタグです。元に戻すことはできません。":
    "This tag is not used anywhere. This cannot be undone.",
  "「{name}」は登録済みです。": "“{name}” already exists.",
  "タグの名前を入力してください。": "Enter the tag name.",
  "タグの名前は30文字以内にしてください。": "Keep the tag name to 30 characters or fewer.",

  // そのほか
  管理の画面の切り替え: "Admin pages",
  コーチの画面の切り替え: "Coach pages",
  "種類を選んでください。": "Choose a type.",
  "返信を入力してください。": "Enter a reply.",
  "返信は1000文字以内にしてください。": "Keep the reply to 1000 characters or fewer.",
  "送信できませんでした。もう一度お試しください。": "Could not send. Please try again.",

  // 届く通知の文
  "{name}さんから新しい連絡があります": "New message from {name}",
  "確認してください。": "Please take a look.",
  "{name}さんの練習動画が送信されました": "{name} sent a practice video",
  "確認して、返信してください。": "Please review it and reply.",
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

  // コーチと管理者の使い方
  練習メニューを英語でも見せる: "Show drills in English too",
  "英語を選んだ保護者・選手に表示します。英語がないメニューは、日本語のまま表示します。":
    "Shown to people who use the app in English. Drills with no English version are shown as written.",
  "「メニュー」で「英語なし」と出ているメニューを開き、「英語（任意）」まで進みます。":
    "Under “Drills”, open one marked “No English version” and go to “English (optional)”.",
  "「AIで英語の下書きを作る」を押します。メニューの文章だけをAIに送ります。":
    "Press “Draft the English with AI”. Only the drill text is sent to the AI.",
  "英語を読んで直し、「変更を保存する」を押します。保存するまで保護者には出ません。":
    "Read and fix the English, then press “Save changes”. Parents do not see it until you save.",
  "選手を登録して、保護者を招待する": "Add a player and invite the parent",
  "担当選手の画面で「選手を登録する」を押します。": "On “My players”, press “Add a player”.",
  "名前を入力して、登録します。": "Enter the name and add the player.",
  "「保護者の招待リンクを発行する」を押します。": "Press “Create a parent invitation link”.",
  "リンクをコピーして、保護者に送ります。": "Copy the link and send it to the parent.",
  "保護者が登録して同意すると、プロフィールや練習メニューを入れられます。":
    "Once the parent signs up and agrees, you can add the profile and practice plans.",
  練習メニューを配信する: "Send a practice plan",
  "選手の画面で「練習メニューを作成する」を押します。":
    "On the player’s page, press “Create a practice plan”.",
  "「ピッチング」「体づくり」などの分野で切り替え、配信するメニューにチェックを付けます。いくつでも選べます。":
    "Switch between areas such as “Pitching” and “Conditioning” and tick the drills to send. You can choose as many as you like.",
  "開始日と、1週間か2週間かを選びます。": "Choose the start date and 1 or 2 weeks.",
  "下のボタンで配信します。": "Press the button at the bottom to send it.",
  前回と同じ内容で配信する: "Send the same plan as last time",
  "「練習メニューを作成する」を開き、「前回と同じ内容にする」を押します。":
    "Open “Create a practice plan” and press “Same as last time”.",
  "変えたい所を直して、下のボタンで配信します。":
    "Change what you need and press the button at the bottom to send it.",
  "保護者・選手も記録できます。まちがえた記録は「すべての記録を見る」から消せます。":
    "The family can add records too. Delete mistakes from “See all records”.",
  "選手の画面で「今日の記録を付ける」を押します。":
    "On the player’s page, press “Add today’s record”.",
  見本の動画と練習メニューを追加する: "Add sample videos and drills",
  "「見本の動画」を開き、「動画を登録する」を押します。":
    "Open “Sample videos” and press “Add a video”.",
  "YouTube・Instagram・XのURLと名前を入れ、種類を選んで登録します。":
    "Enter a YouTube, Instagram or X URL and a name, choose the type, and add it.",
  "「この動画からドリルを追加する」を押します。": "Press “Add a drill from this video”.",
  "名前・目的・やり方・動画の時間を入れて、登録します。":
    "Enter the name, purpose, steps and video times, then add it.",
  "追加した分は、ほかのコーチも使えます。直せるのは、自分が追加した分だけです。一覧は、上の欄で追加した人や分野を選ぶと絞り込めます。":
    "Other coaches can use what you add. You can edit only your own. Use the boxes at the top to filter the list by who added it or by area.",
  "タグを追加する・直す": "Add or rename a tag",
  "ほかの人が追加したタグも使えます。削除は管理者に頼んでください。":
    "You can use tags added by others too. Ask an admin to delete a tag.",
  "「タグ」を開き、言葉を入れて「追加する」を押します。選手の名前は入れません。":
    "Open “Tags”, enter a word and press “Add”. Do not use player names.",
  "直すときは「自分が追加したタグ」から選び、「変更する」を押します。":
    "To rename one, choose it under “Tags you added” and press “Rename”.",
  動画に返信する: "Reply to a video",
  "担当選手の画面で、返信を待っている動画を押します。":
    "On “My players”, press a video waiting for your reply.",
  "動画を見て返信を書き、「返信を送る」を押します。":
    "Watch the video, write a reply and press “Send reply”.",
  "保護者・選手に連絡する": "Message the family",
  "ほかの担当コーチには見えません。管理者は見られます。送った後は直せません。":
    "Other coaches cannot see your messages. Admins can. They cannot be edited after sending.",
  "選手の画面で「連絡」を押します。新しい連絡は、担当選手の画面の上に出ます。":
    "On the player’s page, press “Messages”. New messages appear at the top of “My players”.",
  選手の課題を追加する: "Add a focus point",
  "選手の画面の下にある「新しい課題を書く」を押します。":
    "Press “Add a focus point” near the bottom of the player’s page.",
  "課題を書いて、「課題を追加する」を押します。":
    "Write what to work on and press “Add focus point”.",
  コーチを招待する: "Invite a coach",
  "「コーチの招待リンクを発行する」を押します。": "Press “Create a coach invitation link”.",
  "リンクをコピーして、コーチに送ります。": "Copy the link and send it to the coach.",
  動画と練習メニューを登録する: "Add videos and drills",
  "「動画」を開き、「動画を登録する」を押します。": "Open “Videos” and press “Add a video”.",
  "担当コーチを追加する・外す": "Add or remove a player’s coach",
  "選手の名前を押して選手の画面を開き、「担当コーチ」で追加するコーチと分野を選びます。":
    "Press the player’s name. Under “Coach”, choose the coach to add and the areas.",
  "「担当に追加する」を押し、説明を読んで「追加する」を押します。外すときは「担当から外す」を押します。":
    "Press “Add coach”, read the explanation and press “Add”. To remove one, press “Remove coach”.",
  "コーチは、選んだ分野のメニューだけを配信できます。分野は「分野を変える」で直せます。追加したコーチは、その選手の動画も見られます。":
    "A coach can send drills only in the chosen areas. Change them with “Change areas”. An added coach can also see that player’s videos.",
  パスワードの再設定リンクを出す: "Create a password reset link",
  "「利用者・選手」の下にある利用者から、名前を押します。":
    "Press a name in the user list near the bottom of “Users & players”.",
  "「パスワード再設定リンクを発行する」を押し、出たリンクを本人に送ります。":
    "Press “Create a password reset link” and send the link to that person.",
  選手の情報をすべて消す: "Delete all information about a player",
  "選手の画面の一番下で「この選手の情報をすべて消す」を押します。":
    "At the very bottom of the player’s page, press “Delete all information about this player”.",
  "動画・記録がすべて消え、元に戻せません。指導が終わっただけのときは、担当コーチの「指導を終了する」を使います。":
    "All videos and records are deleted and cannot be restored. If coaching has simply ended, the coach should use “End coaching” instead.",
};
