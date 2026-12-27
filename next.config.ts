import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 開発用アイコンが画面の文字に重なるのを防ぐ
  devIndicators: false,
  // next dev による AGENTS.md の自動生成を止める
  agentRules: false,
  poweredByHeader: false,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        // 別のサイトに埋め込んで押させる攻撃を防ぐ
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        { key: "X-Content-Type-Options", value: "nosniff" },
      ],
    },
  ],
  experimental: {
    agentUpgrade: false,
    // 縮小した身体写真（3MBまで）をサーバーで受け取る
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;
