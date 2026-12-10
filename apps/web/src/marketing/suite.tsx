"use client";

import { useEffect, useRef } from "react";
import { FormatArt } from "@/dashboard/format-art";
import type { ArtKind } from "@/lib/presets";
import { Caption, Pinned, Word } from "./scene";

const ITEMS: { kind: ArtKind; name: string; line: string; status: string }[] = [
  {
    kind: "square",
    name: "Design",
    line: "Posters, social posts, print.",
    status: "Live in preview",
  },
  {
    kind: "slides",
    name: "Slides",
    line: "Decks from an outline, one idea per slide.",
    status: "Next",
  },
  {
    kind: "doc",
    name: "Docs",
    line: "Writing where suggestions are changes you accept.",
    status: "Planned",
  },
  { kind: "sheet", name: "Sheets", line: "Formulas and charts in your brand.", status: "Planned" },
  { kind: "whiteboard", name: "Whiteboard", line: "Notes, flows and diagrams.", status: "Planned" },
  { kind: "video", name: "Video", line: "Cut and caption short reels.", status: "Planned" },
  { kind: "site", name: "Sites", line: "Pages built from your designs.", status: "Planned" },
];

export function SuiteScene() {
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = track.current!;
    const fit = () =>
      el.style.setProperty("--shift", `${Math.max(0, el.scrollWidth - innerWidth + 48)}px`);
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, []);

  return (
    <Pinned id="suite" label="Suite" className="h-suite">
      <div className="absolute top-24 left-6 md:left-10">
        <Word text="Everything" />
      </div>
      <Caption n="05" word="Suite" tag="Roadmap" className="absolute bottom-10 left-6 md:left-10">
        One canvas, one agent, every format. Slides come next, then docs, sheets and the rest.
      </Caption>
      <div
        ref={track}
        className="track absolute top-1/2 left-0 flex -translate-y-1/3 gap-6 pr-6 pl-6 md:pl-10"
      >
        {ITEMS.map((it, i) => (
          <article key={it.name} className="w-72 shrink-0 md:w-96">
            <div className="sheet relative aspect-4/3 overflow-hidden rounded-lg bg-canvas p-8">
              <FormatArt kind={it.kind} className="size-full" />
              <span className="absolute top-3 left-3 font-mono text-2xs text-fg-subtle">
                0{i + 1}
              </span>
            </div>
            <div className="mt-4 flex items-baseline justify-between gap-3">
              <h3 className="font-display text-3xl">{it.name}</h3>
              <span className={i === 0 ? "text-brand text-xs" : "text-fg-subtle text-xs"}>
                {it.status}
              </span>
            </div>
            <p className="mt-1 text-fg-muted">{it.line}</p>
          </article>
        ))}
      </div>
    </Pinned>
  );
}
