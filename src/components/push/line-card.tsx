import { getT } from "@/lib/i18n/server";
import { turnOffLine } from "@/actions/push";
import { getLineUrls, isLineOn, isLineReady } from "@/lib/line";

/** {t("LINEでも受け取る")}ための案内。公式LINEのキーがない間は出さない */
export async function LineCard({ userId }: { userId: string }) {
  if (!isLineReady()) return null;
  const t = await getT();
  if (await isLineOn(userId)) {
    return (
      <section className="card space-y-3">
        <h2 className="font-bold">{t("LINEでも通知を受け取っています")}</h2>
        <form action={turnOffLine}>
          <button type="submit" className="btn-secondary">
            {t("LINEの通知を止める")}
          </button>
        </form>
      </section>
    );
  }
  const urls = await getLineUrls(userId);
  return (
    <section className="card space-y-3">
      <h2 className="font-bold">{t("LINEでも受け取る")}</h2>
      {urls ? (
        <>
          <p>
            {t(
              "スマホで操作してください。通知の文（選手とコーチの名前と用件）が、LINEにも送られます。",
            )}
          </p>
          <ol className="list-decimal space-y-4 pl-6">
            <li>
              {t("公式LINEを友だちに追加する")}
              <a href={urls.friend} className="btn-secondary mt-2 w-full">
                {t("友だちに追加する")}
              </a>
            </li>
            <li>
              {t("この画面に戻って下のボタンを押し、入っている文をそのまま送る")}
              <a href={urls.connect} className="btn-secondary mt-2 w-full">
                {t("LINEを開いて送る")}
              </a>
            </li>
            <li>{t("「つながりました」と返事が届けば完了です")}</li>
          </ol>
          <p className="text-sm text-slate-700">
            {t("文は1時間だけ使えます。ほかの人には送らないでください。")}
          </p>
        </>
      ) : (
        <p>{t("いまはLINEにつながりません。時間をおいて、もう一度開いてください。")}</p>
      )}
    </section>
  );
}
