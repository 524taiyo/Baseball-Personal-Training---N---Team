import { getT } from "@/lib/i18n/server";
import { redirect } from "next/navigation";
import { Board } from "@/components/board";
import { LineCard } from "@/components/push/line-card";
import { PushSwitch } from "@/components/push/push-switch";
import { getPushPublicKey, isPushOn } from "@/lib/push";
import { getViewer, type Role } from "@/lib/viewer";

const kinds: Partial<Record<Role, string[]>> = {
  coach: ["担当選手の練習動画が送信されたとき", "担当選手から連絡が届いたとき"],
  guardian: [
    "コーチから練習メニューが届いたとき",
    "練習動画に返信があったとき",
    "コーチから連絡が届いたとき",
  ],
};

export default async function NotificationsPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/notifications");
  const [publicKey, on] = await Promise.all([getPushPublicKey(), isPushOn(viewer.id)]);
  const t = await getT();
  const items = viewer.roles.flatMap((role) => kinds[role] ?? []);
  return (
    <div className="space-y-6">
      <Board title={t("通知の設定")} back={{ href: "/", label: t("最初の画面") }} />
      <PushSwitch publicKey={publicKey} on={on} />
      <LineCard userId={viewer.id} />
      {items.length > 0 && (
        <section className="card">
          <h2 className="font-bold">{t("知らせること")}</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {items.map((item) => (
              <li key={item}>{t(item)}</li>
            ))}
          </ul>
        </section>
      )}
      <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
        <li>
          {t(
            "選手やコーチの名前が、ロック中の画面にも出ます。出したくないときは、スマホの設定で変えられます。",
          )}
        </li>
        <li>
          {t("アプリの通知の設定は端末ごとです。ログアウトすると、その端末には届かなくなります。")}
        </li>
      </ul>
    </div>
  );
}
