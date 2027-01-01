import { LangProvider } from "@/components/lang-provider";
import { en, enStaff } from "@/lib/i18n/en";
import { getLang, translateFor } from "@/lib/i18n/server";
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
  const lang = await getLang();
  const t = translateFor(lang);
  // 端末に送る訳は、その人が使う画面の分だけにする
  const staff = viewer?.roles.some((role) => role !== "guardian");
  const english = staff ? { ...en, ...enStaff } : en;
  return (
    <html lang={lang} className={digits.variable}>
      <body className="flex min-h-dvh flex-col">
        <LangProvider lang={lang} dictionary={lang === "en" ? english : null}>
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
