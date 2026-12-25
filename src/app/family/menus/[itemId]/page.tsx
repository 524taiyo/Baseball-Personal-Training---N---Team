import { MenuDetail } from "@/components/family/menu-detail";

export default async function MenuPage({ params }: { params: Promise<{ itemId: string }> }) {
  return <MenuDetail itemId={(await params).itemId} />;
}
