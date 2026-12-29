import { defineConfig } from "@playwright/test";
import { LOCAL_PUBLISHABLE_KEY, LOCAL_SECRET_KEY, LOCAL_URL } from "./tests/local-supabase";

const url = "http://localhost:3100";

// 事前に npm run db:start と npm run build が必要。
// 接続先はローカルのDBに固定し、.env.local の本物のDBは使わない。
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  use: {
    baseURL: url,
    viewport: { width: 375, height: 812 },
    locale: "ja-JP",
    timezoneId: "Asia/Tokyo",
    // 本物のマイクの代わりに、一定の間隔で鳴る音を使う
    launchOptions: {
      args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
    },
  },
  webServer: [
    // 本物のAIの代わりに、決まった答えを返す
    { command: "node e2e/fake-ai.mjs", url: "http://localhost:3101" },
    { command: "node e2e/fake-push.mjs", url: "http://localhost:3102" },
    { command: "node e2e/fake-line.mjs", url: "http://localhost:3103" },
    {
      command: "npm run start -- -p 3100",
      url: `${url}/login`,
      env: {
        SUPABASE_URL: LOCAL_URL,
        SUPABASE_PUBLISHABLE_KEY: LOCAL_PUBLISHABLE_KEY,
        SUPABASE_SECRET_KEY: LOCAL_SECRET_KEY,
        CLOUDFLARE_AI_URL: "http://localhost:3101",
        CLOUDFLARE_API_TOKEN: "test",
        PUSH_TEST_URL: "http://localhost:3102",
        LINE_API_URL: "http://localhost:3103",
        LINE_CHANNEL_ID: "100",
        LINE_CHANNEL_SECRET: "line-secret",
      },
    },
  ],
});
