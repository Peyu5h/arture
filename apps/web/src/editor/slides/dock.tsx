"use client";

import { useState } from "react";
import type { Viewport } from "../viewport";
import { Notes } from "./notes";
import { Overview } from "./overview";
import { Strip } from "./strip";

// what a design made of slides has under its canvas
export function SlideDock({ vp, page }: { vp: Viewport; page: string }) {
  const [all, setAll] = useState(false);
  return (
    <>
      <Notes key={page} vp={vp} page={page} />
      <Strip vp={vp} page={page} onAll={() => setAll(true)} />
      {all && <Overview vp={vp} page={page} onClose={() => setAll(false)} />}
    </>
  );
}
