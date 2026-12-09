import type { Metadata } from "next";
import { EditorClient } from "./editor-client";

export const metadata: Metadata = { title: "Editor" };

export default async function EditorPage({ params }: PageProps<"/app/d/[docId]">) {
  const { docId } = await params;
  return <EditorClient docId={docId} />;
}
