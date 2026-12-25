import type { Metadata } from "next";
import { SheetClient } from "./sheet-client";

export const metadata: Metadata = { title: "Sheet" };

export default async function SheetPage({ params }: PageProps<"/app/x/[id]">) {
  const { id } = await params;
  return <SheetClient id={id} />;
}
