import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ThumbSheet } from "./sheet";

export const metadata: Metadata = { title: "Thumbnails", robots: { index: false } };

export default function ThumbsPage() {
  if (process.env.VERCEL_ENV === "production") notFound();
  return <ThumbSheet />;
}
