import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

// 使い方ページの画像を撮り直す（npm run guide:shots）。手元のDBを初期化し、架空の選手だけを使う
export default defineConfig(base, {
  testMatch: "guide-shots.ts",
  use: { viewport: { width: 375, height: 480 }, deviceScaleFactor: 2 },
});
