import { getT } from "@/lib/i18n/server";
import { FamilyFrame } from "@/components/family/family-frame";
import { DrillLinks } from "@/components/video/submissions";
import { listSubmissions } from "@/lib/queries";

export default async function FamilyVideosPage({ searchParams }: PageProps<"/family/videos">) {
  const t = await getT();
  return (
    <FamilyFrame path="/family/videos" requested={(await searchParams).player}>
      {async (player) => (
        <>
          <p className="text-slate-700">
            {t("動画は「練習」のメニューから送れます。ドリルごとに、最新と前回の2本が残ります。")}
          </p>
          <DrillLinks
            submissions={await listSubmissions(player.id)}
            side="family"
            href={(menuId) => `/family/videos/${menuId}?player=${player.id}`}
          />
        </>
      )}
    </FamilyFrame>
  );
}
