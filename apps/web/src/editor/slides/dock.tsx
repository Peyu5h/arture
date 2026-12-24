"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, useSyncExternalStore } from "react";
import { showing } from "../present/request";
import type { Viewport } from "../viewport";
import { Notes } from "./notes";
import { Overview } from "./overview";
import { Strip } from "./strip";

const Stage = dynamic(() => import("../present/stage").then((m) => m.Stage), {
  ssr: false,
  loading: () => <div className="fixed inset-0 z-(--z-dialog) bg-black" />,
});

// what a design made of slides has under its canvas, and over it when it is presented
export function SlideDock({ vp, page, docId }: { vp: Viewport; page: string; docId: string }) {
  const [all, setAll] = useState(false);
  const from = useSyncExternalStore(showing.subscribe, showing.get, showing.get);
  useEffect(() => showing.stop, []);
  return (
    <>
      <Notes key={page} vp={vp} page={page} />
      <Strip vp={vp} page={page} onAll={() => setAll(true)} />
      {all && <Overview vp={vp} page={page} onClose={() => setAll(false)} />}
      {from && <Stage vp={vp} docId={docId} from={from} />}
    </>
  );
}
