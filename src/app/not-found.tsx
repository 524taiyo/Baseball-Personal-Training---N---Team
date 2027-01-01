import { getT } from "@/lib/i18n/server";
import Link from "next/link";

export default async function NotFound() {
  const t = await getT();
  return (
    <div className="card space-y-4">
      <h1 className="text-xl font-bold">{t("ページが見つかりません")}</h1>
      <Link href="/" className="btn-secondary">
        {t("最初の画面へ戻る")}
      </Link>
    </div>
  );
}
