import type { Metadata } from "next";
import { PdfClient } from "./pdf-client";

export const metadata: Metadata = { title: "PDF" };

export default async function PdfPage({ params }: PageProps<"/app/f/[id]">) {
  const { id } = await params;
  return <PdfClient id={id} />;
}
