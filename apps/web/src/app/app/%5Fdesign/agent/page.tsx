import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AgentGallery } from "./agent-gallery";

export const metadata: Metadata = { title: "Agent kit", robots: { index: false } };

export default function AgentKitPage() {
  if (process.env.VERCEL_ENV === "production") notFound();
  return <AgentGallery />;
}
