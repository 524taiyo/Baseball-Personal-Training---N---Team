import { MenuListPage } from "@/components/menu/menu-pages";

export default async function Page({ searchParams }: PageProps<"/admin/menus">) {
  return <MenuListPage side="admin" saved={(await searchParams).saved === "1"} />;
}
