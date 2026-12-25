"use client";

import dynamic from "next/dynamic";

export const SheetClient = dynamic(() => import("@/sheet/editor").then((m) => m.SheetEditor), {
  ssr: false,
  loading: () => <div aria-busy className="h-dvh bg-surface" />,
});
