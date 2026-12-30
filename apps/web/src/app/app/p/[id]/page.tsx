import type { Metadata } from "next";
import { PhotoClient } from "./photo-client";

export const metadata: Metadata = { title: "Photo" };

export default async function PhotoPage({ params }: PageProps<"/app/p/[id]">) {
  const { id } = await params;
  return <PhotoClient id={id} />;
}
