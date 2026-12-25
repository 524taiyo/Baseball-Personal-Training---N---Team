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
- VercelとSupabaseの料金・商用利用条件・容量上限は未確認。Phase 2 の前に最新情報を確認する。

## 2. 画面構成

```mermaid
flowchart LR
  Top[画面切り替え・仮] --> C[コーチ: 選手一覧]
  Top --> F[保護者・選手: ホーム]
  C --> P[選手詳細・現在の配信] --> A[メニュー作成・配信]
  F --> M[メニュー詳細]
  C -.Phase 4.-> R[動画レビュー]
  F -.Phase 2.-> H[履歴]
  M -.Phase 4.-> V[動画提出]
  Admin[管理者画面・Phase 3]
```

実線が Phase 1。

## 3. ディレクトリ構成（Phase 1）

```text
README.md            # PCでの起動手順
docs/
src/
  app/
    page.tsx                                 # 画面切り替え
    coach/page.tsx                           # 選手一覧
    coach/players/[playerId]/page.tsx        # 選手詳細
    coach/players/[playerId]/assign/page.tsx # メニュー作成・配信
    family/page.tsx                          # 選手切り替え・現在のメニュー
    family/menus/[itemId]/page.tsx           # メニュー詳細
  components/        # 共通の画面部品
  data/              # 架空の選手・メニュー
  lib/
    types.ts         # 型定義
    assignments.ts   # 期間・状態の計算、入力検証
    storage.ts       # 保存・読み込み（Phase 2でSupabaseに差し替え）
e2e/                 # 主要操作のテスト
```

- 画面はlocalStorageを直接触らず、必ず `storage.ts` を通す。差し替え箇所を1か所に限定するためである。
- Phase 2 で `supabase/migrations/` を追加する。

## 4. データ構造

### Phase 1（ブラウザ内）

```ts
type Player = { id: string; name: string; positions: string[]; issues: string[] };
type TrainingMenu = {
  id: string; name: string; category: "technical" | "physical";
  purpose: string; instructions: string;
};
type Assignment = {
  id: string; playerId: string;
  startDate: string; endDate: string;   // YYYY-MM-DD（日本時間）
  comment: string;
  items: { id: string; menuId: string }[];
  createdAt: string;
  canceledAt?: string;                  // 取り消した配信
};
```

「配信中・配信予定・終了」は保存せず、日付から計算する。取り消した配信は重複判定と保護者側の表示から除く。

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
| Phase 3 | Tags, TrainingMenuTags |
| Phase 4 | VideoSubmissions, VideoReviews |
| Phase 5 | BodyPhotos（評価記録の持ち方もここで設計） |

- 動画は配信項目に紐付ける。選手とメニューの両方をたどれ、どの指導への提出かも残る。
- 共通メニューを後で編集すると過去の配信表示も変わる。配信時の内容を複製するかは Phase 3 の前に決める。

## 5. セキュリティ方針（Phase 2〜）

- 全テーブルでRLSを有効にし、紐付けのない選手のデータはDBが拒否する。
- 権限は利用者が書き換えられない場所で管理する。
- 動画・写真は非公開で保存し、期限付きURLで表示する。
- 管理用キーやAIキーはサーバー側だけに置き、Gitに入れない。
- 「別の保護者」「担当外のコーチ」「未ログイン」で拒否されることを自動テストする。
