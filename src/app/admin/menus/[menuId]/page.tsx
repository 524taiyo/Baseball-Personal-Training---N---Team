import { MenuPage } from "@/components/menu/menu-pages";

export default async function Page({ params }: PageProps<"/admin/menus/[menuId]">) {
  return <MenuPage side="admin" menuId={(await params).menuId} />;
}
