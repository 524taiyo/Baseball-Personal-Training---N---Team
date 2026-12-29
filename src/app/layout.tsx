import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import Link from "next/link";
import { Header } from "@/components/header";
import { getViewer } from "@/lib/viewer";
import "./globals.css";

// 大きな数字だけに使う（SIL Open Font License。fonts/ に同梱）
const digits = localFont({
  src: "./fonts/barlow-condensed-700.woff2",
  weight: "700",
  variable: "--font-digits",
});

export const metadata: Metadata = {
  title: "BASE ONE",
  // 検索結果に出さない
  robots: { index: false, follow: false },
  appleWebApp: { title: "BASE ONE" },
  description:
    "野球の個別トレーニング。コーチが選手一人ひとりに合わせた練習メニューを届けるサービス",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const viewer = await getViewer();
  return (
    <html lang="ja" className={digits.variable}>
      <body className="flex min-h-dvh flex-col">
        <Header />
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6">{children}</main>
        <footer className="mx-auto w-full max-w-2xl px-4 py-6 text-sm text-slate-600">
          {viewer && (
            <Link
              href="/notifications"
              className="mb-2 flex min-h-11 items-center font-bold text-brand"
            >
              通知の設定
            </Link>
          )}
          動作確認版です。架空の選手だけを登録し、実在の選手の情報は入力しないでください。
        </footer>
      </body>
    </html>
  );
}
