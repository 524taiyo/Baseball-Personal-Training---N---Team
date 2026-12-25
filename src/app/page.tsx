import { redirect } from "next/navigation";
import { EmptyCard } from "@/components/ui";
import { getViewer } from "@/lib/viewer";

export default async function HomePage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  if (viewer.roles.includes("coach")) redirect("/coach");
  if (viewer.roles.includes("guardian")) redirect("/family");
  if (viewer.roles.includes("admin")) redirect("/admin");
  return (
    <EmptyCard title="使える画面がまだありません">
      コーチまたは管理者から届いた招待リンクを、このブラウザで開いてください。
    </EmptyCard>
  );
}
