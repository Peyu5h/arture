"use client";

import dynamic from "next/dynamic";

export const PresenterClient = dynamic(
  () => import("@/editor/present/presenter").then((m) => m.Presenter),
  { ssr: false, loading: () => <div aria-busy className="h-dvh bg-bg" /> },
);
