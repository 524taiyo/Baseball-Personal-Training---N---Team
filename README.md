# BASE ONE（野球個別トレーニング）

コーチが選手一人ひとりに合わせた練習メニューを配信するWebアプリ。現在は Phase 7-1（仕上げ）の動作確認版で、架空データだけを使う。

## PCでの起動

1. [Node.js](https://nodejs.org/) 20.9以上をインストールする。
2. このフォルダでターミナルを開き、次を実行する。

   ```bash
   npm install
   cp .env.example .env.local
   ```

3. [SupabaseのAPIキー画面](https://supabase.com/dashboard/project/neqevuigepdxkhkdaedt/settings/api-keys)で、Secret key（`sb_secret_` で始まる値）をコピーする。
4. `.env.local` をテキストエディタで開き、`SUPABASE_SECRET_KEY=` の直後に貼り付けて保存する。このファイルとキーは、他人に渡さない。
5. AI検索も使う場合は、同じように `CLOUDFLARE_ACCOUNT_ID` と `CLOUDFLARE_API_TOKEN` に値を入れる。[CloudflareのWorkers AI画面](https://dash.cloudflare.com/?to=/:account/ai/workers-ai)の「Use REST API」で得られる。
6. LINEの通知も使う場合は、`LINE_CHANNEL_ID` と `LINE_CHANNEL_SECRET` に値を入れる。[LINE公式アカウントの管理画面](https://manager.line.biz/)の「設定」→「Messaging API」で得られる。公開先ではVercelの環境変数に入れ、Webhook URLを `<公開先のアドレス>/api/line` にする。
6. `npm run dev` を実行し、ブラウザで <http://localhost:3000> を開く。終了するときはターミナルで `Ctrl + C`。

## テスト

DBのテストには Docker が必要。PC内のテスト用DBだけを使い、Supabase上のデータには触れない。

```bash
npm run typecheck
npm run lint
npm test                          # 計算と入力検証
npm run db:start                  # テスト用DBの起動
npm run test:access               # DBの権限
npx playwright install chromium   # 初回のみ
npm run build && npm run test:e2e # 画面の通し操作
```

DBの構造を変えたら `npm run db:reset` と `npm run db:types` を実行する。

## 文書

[要件定義](docs/REQUIREMENTS.md)・[技術構成](docs/ARCHITECTURE.md)・[ロードマップ](docs/ROADMAP.md)・[進捗](docs/PROGRESS.md)・[バックアップから戻す手順](docs/BACKUP.md)
