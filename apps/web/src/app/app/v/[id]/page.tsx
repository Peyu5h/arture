import type { Metadata } from "next";
import { VideoClient } from "./video-client";

export const metadata: Metadata = { title: "Video" };

export default async function VideoPage({ params }: PageProps<"/app/v/[id]">) {
  const { id } = await params;
  return <VideoClient id={id} />;
}
