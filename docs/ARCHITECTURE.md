# 技術構成

状態: **承認済み（2026-12-25）**

## 1. 技術スタック

| 案 | Pro | Con |
|---|---|---|
| **A. Next.js＋Supabase（推奨）** | 画面とサーバー処理を1つで管理できる。AIのキーをサーバー側に置ける。認証・DB・動画保存がまとまる | Next.js固有の知識が必要 |
| B. Vite＋React＋Supabase | 構成が軽く Phase 1 は最速 | AIや招待の処理に別のサーバー機能が必要 |
| C. Expo（ネイティブアプリ） | カメラや通知に強い | ストア審査が必要。コーチのPC利用に不向き |

推奨案の構成:

| 領域 | 採用候補 | 導入 |
|---|---|---|
| 画面 | Next.js（App Router）、React、TypeScript、Tailwind CSS | Phase 1 |
| テスト | Vitest（ロジック）、Playwright（主要操作） | Phase 1 |
| 保存 | localStorage → Supabase PostgreSQL | Phase 1 → 2 |
| 認証・権限 | Supabase Auth、Row Level Security（RLS） | Phase 2 |
| 動画・写真 | Supabase Storage（非公開） | Phase 4 |
| 公開先 | Vercel | Phase 2〜（Phase 1 はPCで起動） |
| LLM・音声認識 | 未定 | Phase 6 で選定 |

- 状態管理、UI部品、フォームのライブラリは Phase 1 では導入しない。
- Supabaseは有料プラン（月25ドル〜）を実データ投入前に契約する。Vercelの料金・商用利用条件は未確認で、公開の前に確認する。

## 2. 画面構成

```mermaid
flowchart LR
  I[招待リンク] --> L[ログイン]
  L --> C[コーチ: 担当選手] --> P[選手詳細・課題・招待] --> A[メニュー作成・配信]
  C --> N[選手の登録]
  P --> CH[過去の配信]
  L --> F[保護者・選手: いまの練習] --> M[メニュー詳細]
  F --> H[これまで]
  F --> R[プロフィール]
  L --> Admin[管理: 利用者・全選手]
```

動画の提出・レビューは Phase 4 で加える。

## 3. ディレクトリ構成

```text
supabase/migrations/   # DBの構造と権限（RLS）
src/
  proxy.ts             # 未ログインならログイン画面へ移す
  app/                 # 画面（login, invite, coach, family, admin）
  actions/             # 保存・更新の処理
  components/          # 画面部品
  lib/
    queries.ts         # DBからの読み込み
    viewer.ts          # ログイン中の利用者と役割
    assignments.ts     # 期間・状態の計算、入力検証
    supabase/          # DBへの接続。admin.ts は秘密キーを使う
    database.types.ts  # DBから自動生成した型
tests/                 # DBの権限テスト
e2e/                   # 画面の通しテスト
```

- 秘密キーを使うのは、招待の確認・登録とパスワード再設定だけ。それ以外は利用者本人の権限で読み書きし、DBのRLSが可否を決める。

## 4. データ構造

「配信中・配信予定・終了」は保存せず、日付から計算する。期間の重複はDBの制約でも防ぐ。役割（管理者・コーチ・保護者）は `user_roles` 1つの表で持ち、兼任できる。

### 最終形（論理設計）

```mermaid
erDiagram
  USERS ||--o| COACHES : is
  USERS ||--o| GUARDIANS : is
  GUARDIANS ||--o{ GUARDIAN_PLAYER : has
  PLAYERS ||--o{ GUARDIAN_PLAYER : has
  COACHES ||--o{ COACH_PLAYER : has
  PLAYERS ||--o{ COACH_PLAYER : has
  USERS ||--o{ INVITATIONS : issues
  PLAYERS ||--o{ PLAYER_ISSUES : has
  TRAINING_MENUS ||--o{ TRAINING_MENU_TAGS : has
  TAGS ||--o{ TRAINING_MENU_TAGS : has
  PLAYERS ||--o{ TRAINING_ASSIGNMENTS : receives
  COACHES ||--o{ TRAINING_ASSIGNMENTS : creates
  TRAINING_ASSIGNMENTS ||--|{ TRAINING_ASSIGNMENT_ITEMS : contains
  TRAINING_MENUS ||--o{ TRAINING_ASSIGNMENT_ITEMS : used_in
  TRAINING_ASSIGNMENT_ITEMS ||--o{ VIDEO_SUBMISSIONS : for
  VIDEO_SUBMISSIONS ||--o{ VIDEO_REVIEWS : has
  PLAYERS ||--o{ BODY_PHOTOS : has
```

| 導入 | テーブル |
|---|---|
| Phase 2 | Users, Coaches, Guardians, Players, 両Relationships, Invitations, PlayerIssues, TrainingMenus（初期データ）, TrainingAssignments, TrainingAssignmentItems |
| Phase 3 | Tags, Videos（1本を複数のメニューで使う）, TrainingMenuTags, PlayerIssueTags |
| Phase 4 | VideoSubmissions, VideoReviews |
| Phase 5 | BodyPhotos（評価記録の持ち方もここで設計） |

- 動画は配信項目に紐付ける。選手とメニューの両方をたどれ、どの指導への提出かも残る。
- 共通メニューを編集すると、過去の配信の表示も変わる（決定）。配信時の内容は複製しない。

## 5. セキュリティ方針（Phase 2〜）

- 全テーブルでRLSを有効にし、紐付けのない選手のデータはDBが拒否する。
- 権限は利用者が書き換えられない場所で管理する。
- 動画・写真は非公開で保存し、期限付きURLで表示する。
- 管理用キーやAIキーはサーバー側だけに置き、Gitに入れない。
- 「別の保護者」「担当外のコーチ」「未ログイン」で拒否されることを自動テストする。
