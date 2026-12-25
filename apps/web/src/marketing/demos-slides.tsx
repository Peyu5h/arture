"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Pointer } from "./pointer";
import { type Stage, useScript } from "./script";

const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };
// the slide, and what the speaker reads beside it
const SAYS = [
  "Every server room throws heat away.",
  "The first forty flats save 47 a month.",
  "One pump and one pipe. Nothing new in the flat.",
  "From 40 flats to 610 in three years.",
];
const src = (i: number) => `/landing/agents/deck-${(i % SAYS.length) + 1}.webp`;

// the presenter's own screen: this slide, the next one, the notes and the clock
export function SlidesDemo() {
  const root = useScript(async (s: Stage) => {
    const at = (i: number) => {
      s.el("notes")!.textContent = SAYS[i]!;
      s.el("page")!.textContent = `${i + 1} / 10`;
      for (const k of SAYS.keys()) s.set(`next-${k}`, { opacity: k === i ? 1 : 0 });
    };
    for (const k of SAYS.keys()) s.set(`now-${k}`, { opacity: k ? 0 : 1 });
    at(0);
    s.set("you", { ...s.spot("forward", 3, 2), opacity: 0 });
    let sec = 0;
    const talk = (n: number) =>
      s.count(sec, sec + n, n / 4, (v) => {
        sec = v;
        s.el("clock")!.textContent = `00:${String(Math.floor(v)).padStart(2, "0")}`;
      });
    await talk(5);
    await s.to("you", { opacity: 1 }, { duration: 0.2 });
    for (const i of SAYS.keys()) {
      if (!i) continue;
      await s.click("you", "forward", 0.5, 0.55);
      at(i);
      await s.to(`now-${i}`, { opacity: [0, 1] }, { duration: 0.3 });
      await talk(7);
    }
    await s.to("you", { opacity: 0 }, { duration: 0.3 });
    await s.wait(1);
  });
  return (
    <div ref={root} className="demo grid h-full grid-cols-[1fr_30%] gap-3 bg-canvas p-4">
      <div className="flex min-w-0 flex-col gap-3">
        <div className="relative aspect-video overflow-hidden rounded-xs">
          {SAYS.map((say, i) => (
            // biome-ignore lint/performance/noImgElement: a finished slide
            <img
              key={say}
              data-s={`now-${i}`}
              src={src(i)}
              alt=""
              loading="lazy"
              className="absolute inset-0 size-full"
              style={i ? { opacity: 0 } : undefined}
            />
          ))}
        </div>
        <div className="flex items-center gap-2 text-fg-muted">
          <span className="grid size-7 place-items-center rounded-sm ring-1 ring-border">
            <ChevronLeft {...icon} />
          </span>
          <span
            data-s="forward"
            className="grid size-7 place-items-center rounded-sm text-fg ring-1 ring-border-strong transition-[scale] data-pressed:scale-92 data-pressed:bg-surface-active"
          >
            <ChevronRight {...icon} />
          </span>
          <span data-s="page" className="font-mono text-2xs">
            1 / 10
          </span>
          <span data-s="clock" className="ml-auto font-mono text-fg">
            00:05
          </span>
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <p className="text-fg-subtle text-xs">Next</p>
        <div className="relative aspect-video overflow-hidden rounded-xs">
          {SAYS.map((say, i) => (
            // biome-ignore lint/performance/noImgElement: a finished slide
            <img
              key={say}
              data-s={`next-${i}`}
              src={src(i + 1)}
              alt=""
              loading="lazy"
              className="absolute inset-0 size-full"
              style={i ? { opacity: 0 } : undefined}
            />
          ))}
        </div>
        <p className="mt-2 text-fg-subtle text-xs">Notes</p>
        <p data-s="notes" className="min-h-24 text-pretty text-fg text-sm leading-relaxed">
          {SAYS[0]}
        </p>
      </div>
      <span data-s="you" className="studio-cursor">
        <Pointer label="You" />
      </span>
    </div>
  );
}
