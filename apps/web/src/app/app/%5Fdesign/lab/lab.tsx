"use client";

import { Engine } from "@arture/engine";
import { useEffect, useState } from "react";
import { look, type Work } from "@/editor/ask/look";
import { perform } from "@/editor/ask/tools";
import { dataUrl } from "@/editor/export/files";
import { loadCanvasFonts } from "@/lib/font-catalogue";

declare global {
  interface Window {
    lab?: {
      start(w: number, h: number, bg?: string): string;
      tool(name: string, input: unknown): Promise<unknown>;
      look(work?: Work, input?: unknown): ReturnType<typeof look>;
      file(format: "svg" | "pdf"): Promise<string>;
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
    const show = async (work?: Work, input?: unknown) => {
      const r = await look(engine, page, input, work);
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
        tool: (name, input) => perform(engine, page, { name, input }),
        look: show,
        // what Export would download, as a data url
        async file(format) {
          // the exporters read wasm, which only works in the browser
          const { blob } =
            format === "svg"
              ? await (await import("@/editor/export/svg")).svgPage(engine, page, "lab")
              : await (await import("@/editor/export/pdf")).pdfPages(engine, [page], "lab");
          return dataUrl(blob);
        },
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
