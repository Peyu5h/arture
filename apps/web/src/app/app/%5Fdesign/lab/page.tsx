import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Lab } from "./lab";

export const metadata: Metadata = { title: "Lab", robots: { index: false } };

export default function LabPage() {
  if (process.env.VERCEL_ENV === "production") notFound();
  return <Lab />;
}
