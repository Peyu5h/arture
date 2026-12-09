import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Gallery } from "./gallery";

export const metadata: Metadata = { title: "Design system", robots: { index: false } };

export default function DesignPage() {
  if (process.env.VERCEL_ENV === "production") notFound();
  return <Gallery />;
}
