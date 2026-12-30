"use client";

import dynamic from "next/dynamic";

export const PhotoClient = dynamic(() => import("@/photo/editor").then((m) => m.PhotoEditor), {
  ssr: false,
  loading: () => <div aria-busy className="h-dvh bg-canvas" />,
});
