# 野球個別トレーニング

コーチが選手一人ひとりに合わせた練習メニューを配信するWebアプリ。現在は Phase 1（最小MVP・架空データのみ）。

## PCでの起動

1. [Node.js](https://nodejs.org/) 20.9以上をインストールする。
2. このフォルダでターミナルを開き、次を実行する。

   ```bash
   npm install
   npm run dev
   ```

3. ブラウザで <http://localhost:3000> を開く。終了するときはターミナルで `Ctrl + C`。

スマートフォン表示は、Chromeの開発者ツール（F12）で端末アイコンを押して確認する。

配信データは使用中のブラウザだけに保存される。実在の選手の情報は入力しないこと。

## テスト

```bash
npm run typecheck
npm run lint
npm test
npx playwright install chromium   # 初回のみ
npm run build && npm run test:e2e
```

## 文書

[要件定義](docs/REQUIREMENTS.md)・[技術構成](docs/ARCHITECTURE.md)・[ロードマップ](docs/ROADMAP.md)・[進捗](docs/PROGRESS.md)・[Phase 1 確認リスト](docs/PHASE1_CHECKLIST.md)
