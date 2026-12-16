"use client";

import { cn } from "@arture/ui";
import { DrawnCheck, Mascot, type Mood, Shimmer } from "@arture/ui/agent";
import { type MotionValue, useMotionValueEvent } from "motion/react";
import { type ReactNode, useState } from "react";
import { on, span } from "./board-art";
import { Pointer } from "./pointer";
import { Caption, Pinned, Word } from "./scene";

// each helper runs [start, end] of the scroll; the translator runs again after you ask
const LANES: { name: string; task: string; runs: [number, number][]; note: string; ok?: number }[] =
  [
    {
      name: "Layout",
      task: "Grid and spacing for three sizes",
      runs: [[0.12, 0.3]],
      note: "Applied, undo any time",
    },
    {
      name: "Copy",
      task: "Headline in six words or fewer",
      runs: [[0.15, 0.34]],
      note: "Waiting for you",
      ok: 0.5,
    },
    {
      name: "Spanish",
      task: "Spanish version that fits the layout",
      runs: [
        [0.18, 0.4],
        [0.6, 0.72],
      ],
      note: "Waiting for you",
      ok: 0.8,
    },
    {
      name: "Resize",
      task: "Story 9:16 and a web banner",
      runs: [[0.21, 0.44]],
      note: "Waiting for you",
      ok: 0.66,
    },
  ];

function lead(p: number): [Mood, string] {
  if (p < 0.08) return ["idle", "Brief received: Design Week, every size, English and Spanish"];
  if (p < 0.12) return ["thinking", "Splitting the brief into four jobs"];
  if (p < 0.44) return ["working", "Four helpers at work, all on the same file"];
  if (p < 0.58) return ["asking", "Three changes need your yes"];
  if (p < 0.72) return ["working", "Spanish helper is trying again"];
  if (p < 0.82) return ["asking", "One more to review"];
  return ["happy", "All approved. Saved as version 4"];
}

function Lane({ p, lane }: { p: number; lane: (typeof LANES)[number] }) {
  const run = lane.runs.findLast(([a]) => p >= a) ?? lane.runs[0] ?? [0, 1];
  const prog = span(p, run[0], run[1]);
  const busy = p >= run[0] && p < run[1];
  const done = p >= run[1];
  const m: Mood = busy ? "working" : done ? "happy" : "idle";
  return (
    <li className="grid grid-cols-[2.25rem_1fr] items-center gap-3 py-3">
      <Mascot mood={m} size={32} />
      <div className="min-w-0">
        <p className="flex items-baseline gap-2">
          <span className="font-medium text-fg">{lane.name}</span>
          <span className="truncate text-fg-muted text-sm">{lane.task}</span>
        </p>
        <div className="mt-2 h-px bg-border">
          <div
            className="h-px origin-left bg-fg transition-transform duration-200"
            style={{ transform: `scaleX(${prog})` }}
          />
        </div>
        <p className="mt-1.5 font-mono text-2xs text-fg-subtle">
          {busy ? (
            <Shimmer>Working</Shimmer>
          ) : lane.ok && p >= lane.ok ? (
            "Approved"
          ) : done ? (
            lane.note
          ) : (
            "Queued"
          )}
        </p>
      </div>
    </li>
  );
}

// a review card: before/after, then the person's decision; cursor shows up only at the click
function Review({
  p,
  show,
  title,
  children,
  click,
  verdict,
}: {
  p: number;
  show: number;
  title: string;
  children: ReactNode;
  click: [number, "approve" | "again"];
  verdict: number;
}) {
  const [at, kind] = click;
  const done = p >= verdict;
  return (
    <article
      className="bit relative rounded-md border border-border bg-surface p-4"
      {...on(p, show)}
    >
      <p className="flex items-center justify-between font-mono text-2xs text-fg-subtle">
        {title}
        {done && (
          <span className="flex items-center gap-1 text-success">
            <DrawnCheck /> Approved
          </span>
        )}
      </p>
      <div className="mt-3 text-sm">{children}</div>
      <div className="mt-4 flex gap-2 text-sm">
        <span
          className={cn(
            "rounded-sm px-3 py-1 font-medium transition-[scale,background-color] duration-150",
            done ? "bg-surface-raised text-fg-muted" : "bg-accent text-accent-fg",
            kind === "approve" && p >= at && p < at + 0.02 && "scale-95",
          )}
        >
          Approve
        </span>
        <span
          className={cn(
            "rounded-sm px-3 py-1 text-fg-muted ring-1 ring-border transition-[scale] duration-150",
            kind === "again" && p >= at && p < at + 0.02 && "scale-95",
          )}
        >
          Ask again
        </span>
      </div>
      <span
        className="pointer-events-none absolute transition-opacity duration-300"
        style={{
          left: kind === "approve" ? "2.6rem" : "8.2rem",
          bottom: "0.4rem",
          opacity: p >= at - 0.05 && p < at + 0.04 ? 1 : 0,
        }}
      >
        <Pointer label="You" />
      </span>
    </article>
  );
}

function Stage({ pv }: { pv: MotionValue<number> }) {
  const [p, setP] = useState(0);
  useMotionValueEvent(pv, "change", (v) => setP(Math.round(v * 400) / 400));
  const [mood, said] = lead(p);
  const retry = p >= 0.72;
  return (
    <div className="absolute inset-x-6 top-52 bottom-56 grid gap-8 md:top-24 md:right-10 md:bottom-12 md:left-2/5 md:grid-cols-[1.15fr_1fr]">
      <div className="flex min-h-0 flex-col">
        <div className="flex items-center gap-4 border-border border-b pb-5">
          <Mascot mood={mood} size={72} />
          <div>
            <p className="font-display text-3xl leading-none">Arture</p>
            <p className="mt-1.5 text-fg-muted text-sm">{said}</p>
          </div>
        </div>
        <ol className="divide-y divide-border">
          {LANES.map((l) => (
            <Lane key={l.name} p={p} lane={l} />
          ))}
        </ol>
      </div>
      <div className="flex min-h-0 flex-col gap-3 max-md:hidden">
        <p className="font-mono text-2xs text-fg-subtle uppercase tracking-wide">Your review</p>
        <Review p={p} show={0.36} title="Copy · headline" click={[0.5, "approve"]} verdict={0.5}>
          <p className="text-fg-subtle line-through">Five days of talks, studios and much more</p>
          <p className="mt-1 font-display text-fg text-xl">Five days, open doors</p>
        </Review>
        <Review
          p={p}
          show={0.42}
          title={retry ? "Spanish · second try" : "Spanish"}
          click={retry ? [0.8, "approve"] : [0.58, "again"]}
          verdict={0.8}
        >
          <p className="font-display text-fg text-xl">
            {retry ? "Semana del diseño" : "Semana del diseño: cinco días de estudios"}
          </p>
          <p className="mt-1 text-fg-muted text-xs">
            {retry ? "Shorter, fits on two lines" : "Headline runs to three lines"}
          </p>
        </Review>
        <Review p={p} show={0.46} title="Resize · 2 sizes" click={[0.66, "approve"]} verdict={0.66}>
          <div className="flex items-end gap-2">
            <span className="h-14 w-8 rounded-[2px] bg-brand" />
            <span className="h-8 w-24 rounded-[2px] bg-fg/80" />
            <span className="text-fg-muted text-xs">Story and banner</span>
          </div>
        </Review>
      </div>
    </div>
  );
}

export function AgentsScene() {
  return (
    <Pinned id="agents" label="Agents" className="h-scene">
      {(pv) => (
        <>
          <div className="absolute top-24 left-6 md:left-10">
            <Word text="Agents" />
          </div>
          <Caption
            n="03"
            word="Agents"
            tag="In preview"
            className="absolute bottom-10 left-6 md:left-10"
          >
            One lead agent splits the brief. Helpers work side by side on the same file, and
            anything big waits in your review.
          </Caption>
          <Stage pv={pv} />
        </>
      )}
    </Pinned>
  );
}
