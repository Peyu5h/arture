import type { Metadata } from "next";
import { DocClient } from "./doc-client";

export const metadata: Metadata = { title: "Document" };

export default async function DocumentPage({ params }: PageProps<"/app/w/[id]">) {
  const { id } = await params;
  return <DocClient id={id} />;
}
