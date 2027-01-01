"use client";

import dynamic from "next/dynamic";

export const ResumeClient = dynamic(() => import("@/resume/editor").then((m) => m.ResumeEditor), {
  ssr: false,
  loading: () => <div aria-busy className="h-dvh bg-bg" />,
});
