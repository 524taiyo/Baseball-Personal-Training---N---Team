import { MenuListPage } from "@/components/menu/menu-pages";

export default async function Page({ searchParams }: PageProps<"/coach/menus">) {
  return <MenuListPage side="coach" saved={(await searchParams).saved === "1"} />;
}
