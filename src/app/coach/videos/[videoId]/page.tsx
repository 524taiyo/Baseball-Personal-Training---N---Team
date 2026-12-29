import { VideoPage } from "@/components/menu/video-pages";

export default async function Page({ params, searchParams }: PageProps<"/coach/videos/[videoId]">) {
  const [{ videoId }, { saved }] = await Promise.all([params, searchParams]);
  return <VideoPage side="coach" videoId={videoId} saved={saved === "1"} />;
}
