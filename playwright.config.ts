import { defineConfig } from "@playwright/test";

const url = "http://localhost:3100";

// 事前に npm run build が必要
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  use: {
    baseURL: url,
    viewport: { width: 375, height: 812 },
    locale: "ja-JP",
    timezoneId: "Asia/Tokyo",
  },
  webServer: { command: "npm run start -- -p 3100", url },
});
