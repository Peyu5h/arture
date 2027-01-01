import type { Metadata } from "next";
import { ResumeClient } from "./resume-client";

export const metadata: Metadata = { title: "Resume" };

export default async function ResumePage({ params }: PageProps<"/app/r/[id]">) {
  const { id } = await params;
  return <ResumeClient id={id} />;
}
