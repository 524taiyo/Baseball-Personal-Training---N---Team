import { getT } from "@/lib/i18n/server";

/** 現在の球速と目標の球速。棒は、目標までの近さ */
export async function SpeedGauge({
  speed,
  target,
}: {
  speed: number | null;
  target: number | null;
}) {
  if (speed === null || target === null) return null;
  const t = await getT();
  return (
    <>
      <dl className="mt-3 flex items-end justify-between">
        <div className="flex flex-row-reverse items-end gap-2">
          <dt className="pb-1 text-xs text-board-sub">{t("現在の球速")}</dt>
          <dd className="digits text-[3.25rem] whitespace-nowrap">
            {speed}
            <span className="ml-1 text-lg">km/h</span>
          </dd>
        </div>
        <div className="flex items-end gap-2 text-accent">
          <dt className="pb-1 text-xs whitespace-nowrap">{t("目標")}</dt>
          <dd className="digits text-[2rem] whitespace-nowrap">{target}</dd>
        </div>
      </dl>
      <div aria-hidden="true" className="mt-2 h-2 overflow-hidden bg-white/20">
        <div
          className="speed-bar h-full bg-accent"
          style={{ width: `${Math.min(100, (speed / target) * 100)}%` }}
        />
      </div>
    </>
  );
}
