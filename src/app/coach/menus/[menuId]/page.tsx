import { MenuPage } from "@/components/menu/menu-pages";

export default async function Page({ params }: PageProps<"/coach/menus/[menuId]">) {
  return <MenuPage side="coach" menuId={(await params).menuId} />;
}
