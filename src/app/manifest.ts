import type { MetadataRoute } from "next";

/** スマホのホーム画面に追加したときの名前とアイコン */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "野球個別トレーニング",
    short_name: "野球トレ",
    lang: "ja",
    start_url: "/",
    display: "standalone",
    background_color: "#f0f3ee",
    theme_color: "#0b3b27",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
