"use client";

import dynamic from "next/dynamic";

export const EditorClient = dynamic(() => import("@/editor/editor").then((m) => m.Editor), {
  ssr: false,
  loading: () => <div aria-busy className="h-dvh bg-canvas" />,
});
