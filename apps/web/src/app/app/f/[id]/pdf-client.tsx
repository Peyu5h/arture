"use client";

import dynamic from "next/dynamic";

export const PdfClient = dynamic(() => import("@/pdf/editor").then((m) => m.PdfEditor), {
  ssr: false,
  loading: () => <div aria-busy className="h-dvh bg-canvas" />,
});
