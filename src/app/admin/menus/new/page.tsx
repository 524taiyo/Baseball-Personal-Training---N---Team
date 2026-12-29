import { NewMenuPage } from "@/components/menu/menu-pages";

export default async function Page({ searchParams }: PageProps<"/admin/menus/new">) {
  return <NewMenuPage side="admin" videoId={(await searchParams).video} />;
}
