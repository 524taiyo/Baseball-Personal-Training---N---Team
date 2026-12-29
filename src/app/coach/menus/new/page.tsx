import { NewMenuPage } from "@/components/menu/menu-pages";

export default async function Page({ searchParams }: PageProps<"/coach/menus/new">) {
  return <NewMenuPage side="coach" videoId={(await searchParams).video} />;
}
