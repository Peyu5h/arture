import type { Metadata } from "next";
import { InlineScript } from "@/components/inline-script";
import { Editor } from "@/editor/editor";
import { startScript } from "@/editor/start";

export const metadata: Metadata = { title: "Editor" };

export default async function EditorPage({ params }: PageProps<"/app/d/[docId]">) {
  const { docId } = await params;
  return (
    <>
      <InlineScript html={startScript} />
      <Editor key={docId} docId={docId} />
    </>
  );
}
