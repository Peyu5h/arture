import type { Metadata } from "next";
import { PresenterClient } from "./presenter-client";

export const metadata: Metadata = { title: "Presenter" };

export default async function PresenterPage({ params }: PageProps<"/app/present/[docId]">) {
  const { docId } = await params;
  return <PresenterClient docId={docId} />;
}
