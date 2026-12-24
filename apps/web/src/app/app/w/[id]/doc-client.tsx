"use client";

import dynamic from "next/dynamic";

export const DocClient = dynamic(() => import("@/docs/editor").then((m) => m.DocEditor), {
  ssr: false,
  loading: () => <div aria-busy className="h-dvh bg-bg" />,
});
