"use client";

import { runTool } from "@arture/ai-client";
import { Engine } from "@arture/engine";
import { useEffect, useState } from "react";
import { host, look, runSlow } from "@/editor/ask/tools";
import { loadCanvasFonts } from "@/lib/canvas-fonts";

declare global {
  interface Window {
    lab?: {
      start(w: number, h: number, bg?: string): string;
      tool(name: string, input: unknown): Promise<unknown>;
      look(): ReturnType<typeof look>;
      layers(): unknown[];
    };
  }
}

// the agent's real tools on a bare page, driven from outside by evals/src/posters.ts and e2e
export function Lab() {
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    let engine = new Engine();
    let page = "";
    const show = async () => {
      const r = await look(engine, page);
      if (r.ok) setSrc(r.image);
      return r;
    };
    void loadCanvasFonts().then(() => {
      window.lab = {
        start(w, h, bg = "#ffffff") {
          engine = new Engine();
          page = engine.addPage(w, h, bg);
          return page;
        },
        // headless runs take the recommended answer, everything else is what the dock does
        tool: async (name, input) =>
          (await runSlow(engine, page, name, input)) ?? runTool(engine, page, name, input, host()),
        look: show,
        layers: () => [...engine.store.all()],
      };
      document.documentElement.dataset.lab = "ready";
    });
    return () => {
      delete window.lab;
    };
  }, []);
  // biome-ignore lint/performance/noImgElement: rendered data url
  return <div className="p-6">{src && <img src={src} alt="Current design" />}</div>;
}
