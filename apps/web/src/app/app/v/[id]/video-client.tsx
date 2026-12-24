"use client";

import dynamic from "next/dynamic";

export const VideoClient = dynamic(() => import("@/video/editor").then((m) => m.VideoEditor), {
  ssr: false,
  loading: () => <div aria-busy className="h-dvh bg-canvas" />,
});
