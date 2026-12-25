import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 開発用アイコンが画面の文字に重なるのを防ぐ
  devIndicators: false,
  // next dev による AGENTS.md の自動生成を止める
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
