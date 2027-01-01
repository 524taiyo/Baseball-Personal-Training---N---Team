import { getT } from "@/lib/i18n/server";
import { redirect } from "next/navigation";
import { Board } from "@/components/board";
import { commonGuides, roleGuides, type Guide, type GuideStep } from "@/lib/guide";
import { getViewer } from "@/lib/viewer";

export default async function GuidePage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/guide");
  const t = await getT();
  const sections = [
    ...roleGuides.filter(({ role }) => viewer.roles.includes(role)),
    { title: "はじめの設定", guides: commonGuides },
  ];
  return (
    <div className="space-y-6">
      <Board
        title={t("使い方")}
        sub={t("知りたいことを押すと、手順が開きます。")}
        back={{ href: "/", label: t("最初の画面") }}
      />
      {sections.map(({ title, guides }) => (
        <section key={title} className="space-y-3">
          <h2 className="text-lg font-bold">{t(title)}</h2>
          <ul className="list-card">
            {guides.map((guide) => (
              <GuideItem key={guide.id} guide={guide} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

async function GuideItem({ guide }: { guide: Guide }) {
  const t = await getT();
  return (
    <li>
      <details id={guide.id}>
        <summary className="flex min-h-14 cursor-pointer items-center px-4 py-3 font-bold hover:bg-slate-50">
          {t(guide.title)}
        </summary>
        <div className="space-y-4 px-4 pt-1 pb-5">
          {guide.note && <p className="text-sm text-slate-700">{t(guide.note)}</p>}
          <ol className="space-y-6">
            {guide.steps.map((step, index) => (
              <Step key={index} step={step} number={index + 1} />
            ))}
          </ol>
        </div>
      </details>
    </li>
  );
}

async function Step({ step, number }: { step: GuideStep; number: number }) {
  const t = await getT();
  // 英語の画面の画像があるのは、保護者・選手の分だけ
  const folder = t.lang === "en" && step.image?.startsWith("family-") ? "en/" : "";
  return (
    <li className="flex gap-3">
      <span aria-hidden="true" className="digits w-5 shrink-0 text-2xl text-brand">
        {number}
      </span>
      <div className="min-w-0 flex-1 space-y-3">
        <p>{t(step.text)}</p>
        {step.icon && <PhoneIcon name={step.icon} />}
        {step.image && (
          // 小さな固定の画像なので、最適化の仕組みは通さない
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/guide/${folder}${step.image}.jpg`}
            alt={t("手順{number}の画面", { number })}
            width={750}
            height={960}
            loading="lazy"
            className="w-full max-w-72 rounded-lg border border-slate-300"
          />
        )}
      </div>
    </li>
  );
}

/** スマホのブラウザにあるボタンの絵 */
async function PhoneIcon({ name }: { name: NonNullable<GuideStep["icon"]> }) {
  const t = await getT();
  return (
    <svg
      role="img"
      aria-label={t(name === "share" ? "共有ボタンの絵" : "︙ボタンの絵")}
      viewBox="0 0 24 24"
      className="size-14 rounded-lg border border-slate-300 fill-none stroke-slate-900 p-3"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {name === "share" ? (
        <path d="M12 15V3m0 0L8 7m4-4 4 4M8 10H5v11h14V10h-3" />
      ) : (
        <path strokeWidth="3" d="M12 5v0M12 12v0M12 19v0" />
      )}
    </svg>
  );
}
