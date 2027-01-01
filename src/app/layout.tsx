import { LangProvider } from "@/components/lang-provider";
import { en } from "@/lib/i18n/en";
import { getOwnLang, translateFor } from "@/lib/i18n/server";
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
  const lang = await getOwnLang();
  const t = translateFor(lang);
  return (
    <html lang={lang} className={digits.variable}>
      <body className="flex min-h-dvh flex-col">
        <LangProvider lang={lang} dictionary={lang === "en" ? en : null}>
          <Header />
          <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6">{children}</main>
          {viewer && (
            <footer className="mx-auto w-full max-w-2xl px-4 py-6 text-sm">
              <Link
                href="/notifications"
                className="flex min-h-11 items-center font-bold text-brand"
              >
                {t("通知の設定")}
              </Link>
            </footer>
          )}
        </LangProvider>
      </body>
    </html>
  );
}
