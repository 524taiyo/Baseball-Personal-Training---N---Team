import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 開発用アイコンが画面の文字に重なるのを防ぐ
  devIndicators: false,
  // next dev による AGENTS.md の自動生成を止める
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    // 縮小した身体写真（3MBまで）をサーバーで受け取る
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;
