"use client";

import { Undo2 } from "lucide-react";
import { at } from "./at";
import { SwatchFan } from "./objects";
import { Poster } from "./poster";
import { Caption, Pinned, Word } from "./scene";

export function ApproveScene() {
  return (
    <Pinned id="approve" label="Approve" className="h-scene">
      <div className="absolute top-24 right-6 md:right-10">
        <Word text="Approve" />
      </div>
      <Caption
        n="03"
        word="Approve"
        tag="Agent in preview"
        className="absolute right-6 bottom-10 left-6 md:left-auto md:right-10"
      >
        Every agent edit arrives as a proposal pointing at its layer. Accept it or keep yours, and a
        whole run undoes in one step.
      </Caption>
      <div className="absolute inset-x-6 top-52 bottom-60 md:top-24 md:right-auto md:bottom-16 md:left-10 md:w-1/2">
        <div className="sheet relative mx-auto flex aspect-video max-h-full flex-col justify-center rounded-sm px-10 text-zinc-900 lg:px-14">
          <p className="font-mono text-xs text-zinc-500">Q4 review · Slide 3</p>
          <div className="relative mt-4">
            <p className="font-display text-4xl leading-tight lg:text-5xl">
              Revenue grew{" "}
              <span style={at(0.2, 0.08)} className="ramp strike text-zinc-400">
                steadily across the quarter
              </span>{" "}
              <span style={at(0.32, 0.06)} className="ramp fade text-brand">
                32 percent in Q4
              </span>
            </p>
            <div
              style={at(0.1, 0.05, 0.86)}
              className="window fade pointer-events-none absolute -inset-3 border border-selection"
            >
              <span className="handle -top-1 -left-1" />
              <span className="handle -top-1 -right-1" />
              <span className="handle -bottom-1 -left-1" />
              <span className="handle -right-1 -bottom-1" />
            </div>
          </div>
          <div className="mt-8 flex h-16 items-end gap-2">
            {[30, 45, 38, 62, 100].map((h, i) => (
              <span
                key={h}
                style={{ height: `${h}%` }}
                className={i === 4 ? "w-8 bg-brand" : "w-8 bg-zinc-300"}
              />
            ))}
          </div>
        </div>
        <div
          style={at(0.14, 0.06, 0.8)}
          className="window show absolute -right-4 -bottom-8 w-64 rounded-lg border border-border bg-surface-raised p-4 text-sm shadow-lg md:-right-24 md:bottom-auto md:top-6"
        >
          <p className="flex items-center gap-2 font-medium">
            <span className="size-2 rounded-full bg-brand" /> Agent
          </p>
          <p className="mt-2 text-fg-muted">
            Lead with the number. Shorter, and the chart now agrees.
          </p>
          <div className="mt-3 flex gap-2">
            <span
              style={at(0.5, 0.04)}
              className="ramp inline-flex h-8 items-center rounded-md bg-accent px-3 font-medium text-accent-fg text-xs"
            >
              Accept
            </span>
            <span className="inline-flex h-8 items-center rounded-md border border-border-strong px-3 text-xs">
              Keep mine
            </span>
          </div>
        </div>
        <p
          style={at(0.82, 0.06)}
          className="ramp show absolute -bottom-12 left-0 flex h-9 items-center gap-2 rounded-full bg-fg px-4 text-bg text-xs"
        >
          <Undo2 size={14} strokeWidth={1.5} absoluteStrokeWidth /> Agent run applied. Undo it all
          with ⌘Z
        </p>
      </div>
    </Pinned>
  );
}

const OUTS = [
  { label: "Story · 1080 × 1920", cls: "aspect-9/16 w-14 md:w-24", a: 0.3, y: 18 },
  { label: "Slide · 1920 × 1080", cls: "aspect-video w-32 md:w-56", a: 0.42, y: 50 },
  { label: "Banner · 1500 × 500", cls: "aspect-3/1 w-36 md:w-60", a: 0.54, y: 82 },
];

export function ResizeScene() {
  return (
    <Pinned id="resize" label="Resize" className="h-scene">
      <div className="absolute top-24 left-6 md:left-10">
        <Word text="Resize" />
      </div>
      <SwatchFan className="right-1/3 bottom-10 w-36 max-md:hidden" r={-14} />
      <Caption
        n="04"
        word="Resize"
        tag="Coming soon"
        className="absolute bottom-10 left-6 md:left-10"
      >
        One design, every format. Turn the poster into a story, a slide and a banner, and the layout
        follows.
      </Caption>
      <div className="absolute inset-x-6 top-52 bottom-56 md:top-20 md:right-10 md:bottom-12 md:left-2/5">
        <div className="relative flex h-full items-center">
          <div className="w-1/3 max-w-60 shrink-0">
            <Poster className="sheet" />
          </div>
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden
            className="h-full w-1/4 shrink-0 overflow-visible"
          >
            {OUTS.map((o) => (
              <path
                key={o.label}
                d={`M0 50 C 50 50, 50 ${o.y}, 100 ${o.y}`}
                pathLength={1}
                fill="none"
                stroke="var(--brand)"
                strokeWidth="1.5"
                vectorEffect="non-scaling-stroke"
                style={at(o.a - 0.2, 0.18)}
                className="ramp draw"
              />
            ))}
          </svg>
          <div className="flex h-full flex-col justify-around">
            {OUTS.map((o) => (
              <figure key={o.label} style={at(o.a, 0.08)} className="ramp show">
                <div className={`sheet mini ${o.cls}`}>
                  <span className="mini-sun" />
                  <span className="mini-title font-display">Festival of sweets</span>
                </div>
                <figcaption className="mt-1.5 font-mono text-2xs text-fg-subtle">
                  {o.label}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </Pinned>
  );
}
