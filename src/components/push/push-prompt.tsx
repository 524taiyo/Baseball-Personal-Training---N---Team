import { getT } from "@/lib/i18n/server";
import Link from "next/link";
import { cookies } from "next/headers";
import { hidePushPrompt } from "@/actions/push";
import { isPushOn } from "@/lib/push";

/** まだこの端末で通知を受け取っていない人への案内 */
export async function PushPrompt({ userId, text }: { userId: string; text: string }) {
  if ((await cookies()).has("push_later") || (await isPushOn(userId))) return null;
  const t = await getT();
  return (
    <section aria-label={t("通知の案内")} className="card space-y-3">
      <p>{text}</p>
      <div className="flex flex-wrap gap-3">
        <Link href="/notifications" className="btn-secondary">
          {t("通知を受け取る")}
        </Link>
        <form action={hidePushPrompt}>
          <button type="submit" className="min-h-11 cursor-pointer px-2 font-bold text-brand">
            {t("あとで")}
          </button>
        </form>
      </div>
    </section>
  );
}
