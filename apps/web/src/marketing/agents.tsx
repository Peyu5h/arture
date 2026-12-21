"use client";

import { cn } from "@arture/ui";
import { DrawnCheck, Mascot, type Mood, Shimmer } from "@arture/ui/agent";
import { Languages, LayoutGrid, type LucideIcon, Scaling, Type } from "lucide-react";
import { type ReactNode, type RefObject, useLayoutEffect, useRef, useState } from "react";
import { CopyArt, LayoutArt, ResizeArt, SpanishArt } from "./agents-art";
import { span } from "./board-art";
import { drift, useLoop } from "./clock";
import { Pointer } from "./pointer";
import { Caption, Word } from "./scene";

const LOOP = 22;
const DONE = 19;
// every helper runs at once; spanish runs twice because its first draft is too long
const RUNS: Record<string, [number, number][]> = {
  layout: [[1.2, 6]],
  copy: [[1.4, 5.2]],
  spanish: [
    [1.6, 7],
    [12.6, 15.4],
  ],
  resize: [[1.8, 8]],
};
// [button, arrive, press]: the cursor travels, settles, then clicks
const CLICKS: [string, number, number][] = [
  ["copy-approve", 8.8, 10],
  ["spanish-again", 10.6, 11.8],
  ["resize-approve", 12.4, 13.6],
  ["spanish-approve", 15.8, 17],
];
const APPROVED = { copy: 10.2, resize: 13.8, spanish: 17.2 } as const;
type Reviewed = keyof typeof APPROVED;

function run(t: number, id: string) {
  const r = RUNS[id] ?? [[0, 1]];
  const cur = r.findLast(([a]) => t >= a) ?? r[0]!;
  return { p: span(t, cur[0], cur[1]), busy: t >= cur[0] && t < cur[1], again: cur !== r[0] };
}

function lead(t: number): [Mood, string] {
  if (t < 1.2) return ["thinking", "Splitting the brief into four jobs"];
  if (t < 8) return ["working", "Four helpers at work on the same file"];
  if (t < 12.6) return ["asking", "Three changes need your yes"];
  if (t < 15.4) return ["working", "Spanish helper is trying again"];
  if (t < 17.2) return ["asking", "One more to review"];
  return ["happy", "All approved. Saved as version 4"];
}

const LANES: { id: string; name: string; Icon: LucideIcon; note: (t: number) => string }[] = [
  { id: "layout", name: "Layout", Icon: LayoutGrid, note: () => "7 layers on a 4 column grid" },
  { id: "copy", name: "Copy", Icon: Type, note: () => "4 words, was 9" },
  {
    id: "spanish",
    name: "Spanish",
    Icon: Languages,
    note: (t) => (t >= 15.4 ? "Fits on two lines" : "Runs to three lines"),
  },
  { id: "resize", name: "Resize", Icon: Scaling, note: () => "Story, square and banner" },
];

function status(t: number, id: string) {
  const { busy, again } = run(t, id);
  if (busy) return again ? "Trying again" : "Working";
  const end = RUNS[id]?.[0]?.[1] ?? 0;
  if (t < end) return "Queued";
  if (id === "layout") return "Applied";
  return t >= APPROVED[id as Reviewed] ? "Approved" : "Waiting for you";
}

function Art({ t, id, p }: { t: number; id: string; p: number }) {
  if (id === "layout") return <LayoutArt p={p} />;
  if (id === "copy") return <CopyArt p={p} />;
  if (id === "spanish") return <SpanishArt p={p} retry={t >= 12.6} />;
  return <ResizeArt p={p} />;
}

function Lane({ t, lane }: { t: number; lane: (typeof LANES)[number] }) {
  const { p, busy } = run(t, lane.id);
  const s = status(t, lane.id);
  return (
    <div className="flex min-w-0 flex-col gap-3 bg-bg p-4">
      <p className="flex items-center gap-2 text-sm">
        <lane.Icon size={15} strokeWidth={1.5} absoluteStrokeWidth className="text-fg-muted" />
        <span className="font-medium text-fg">{lane.name}</span>
        <span
          className={cn(
            "ml-auto font-mono text-2xs",
            s === "Approved" || s === "Applied" ? "text-success-text" : "text-fg-subtle",
          )}
        >
          {busy ? <Shimmer>{s}</Shimmer> : s}
        </span>
      </p>
      <div className="h-36 overflow-hidden rounded-sm bg-canvas p-3">
        <Art t={t} id={lane.id} p={p} />
      </div>
      <div className="h-px bg-border">
        <div className="h-px origin-left bg-fg" style={{ transform: `scaleX(${p})` }} />
      </div>
      <p className="truncate font-mono text-2xs text-fg-subtle">
        {p >= 1 ? lane.note(t) : "Drafting"}
      </p>
    </div>
  );
}

function Review({
  t,
  id,
  show,
  title,
  children,
}: {
  t: number;
  id: Reviewed;
  show: number;
  title: string;
  children: ReactNode;
}) {
  const done = t >= APPROVED[id];
  const press = (k: string) =>
    CLICKS.some(([c, , at]) => c === `${id}-${k}` && t >= at && t < at + 0.3);
  return (
    <article
      // a card still waiting is an inactive control, which is why it may be dim
      aria-disabled={t < show || undefined}
      className="flex flex-col gap-3 bg-bg p-4 transition-opacity duration-500"
      style={{ opacity: t >= show ? 1 : 0.25 }}
    >
      <p className="flex items-center justify-between font-mono text-2xs text-fg-subtle">
        {title}
        {done && (
          <span className="flex items-center gap-1 text-success-text">
            <DrawnCheck /> Approved
          </span>
        )}
      </p>
      <div className="min-h-12 text-sm">{children}</div>
      <div className="mt-auto flex gap-2 text-sm">
        <span
          data-s={`${id}-approve`}
          className={cn(
            "rounded-sm px-3 py-1 font-medium transition-[scale,background-color] duration-150",
            done ? "bg-surface-raised text-fg-muted" : "bg-accent text-accent-fg",
            press("approve") && "scale-92",
          )}
        >
          Approve
        </span>
        <span
          data-s={`${id}-again`}
          className={cn(
            "rounded-sm px-3 py-1 text-fg-muted ring-1 ring-border transition-[scale] duration-150",
            press("again") && "scale-92",
          )}
        >
          Ask again
        </span>
      </div>
    </article>
  );
}

// the person's cursor lands on the real buttons, measured, so it fits any width
function useCursor(stage: RefObject<HTMLDivElement | null>, t: number) {
  const target = CLICKS.findLast(([, arrive]) => t >= arrive - 0.9)?.[0];
  const [pos, setPos] = useState<[number, number]>([0, 0]);
  useLayoutEffect(() => {
    const root = stage.current;
    if (!root) return;
    const place = () => {
      const r = root.getBoundingClientRect();
      const el = target ? root.querySelector(`[data-s="${target}"]`) : null;
      if (!el) return setPos([r.width * 0.82, r.height * 0.92]);
      const b = el.getBoundingClientRect();
      setPos([b.left - r.left + b.width * 0.55, b.top - r.top + b.height * 0.6]);
    };
    place();
    addEventListener("resize", place);
    return () => removeEventListener("resize", place);
  }, [stage, target]);
  return pos;
}

export function AgentsScene() {
  const stage = useRef<HTMLDivElement>(null);
  const t = useLoop(stage, LOOP, 0.4, DONE);
  const [mood, said] = lead(t);
  const [x, y] = useCursor(stage, t);
  const [dx, dy] = drift(t, 3);
  const retry = t >= 15.4;
  return (
    <section id="agents" aria-label="Agents" className="border-border border-t py-28">
      <div className="mx-auto flex max-w-360 flex-wrap items-end justify-between gap-8 px-6 md:px-10">
        <Word text="Agents" />
        <Caption n="03" word="Agents" tag="In preview">
          One lead agent splits the brief. Four helpers work at the same time on the same file, and
          anything big waits for your yes.
        </Caption>
      </div>
      <div className="mx-auto mt-14 max-w-360 px-6 md:px-10">
        <div
          ref={stage}
          role="img"
          aria-label="A lead agent hands a launch brief to four helpers for layout, copy, Spanish and resizing; they work in parallel and you approve their changes"
          className="relative select-none overflow-hidden rounded-md border border-border"
        >
          <div className="flex flex-wrap items-center gap-4 border-border border-b bg-surface px-5 py-4">
            <Mascot mood={mood} size={44} />
            <div className="min-w-0">
              <p className="font-display text-2xl leading-none">Arture</p>
              <p className="mt-1 text-fg-muted text-sm">
                {mood === "working" ? <Shimmer>{said}</Shimmer> : said}
              </p>
            </div>
            <p className="ml-auto max-w-md rounded-sm bg-bg px-3 py-2 text-fg-muted text-sm ring-1 ring-border max-md:hidden">
              Brief: Design Week launch, every size, English and Spanish
            </p>
          </div>
          <div className="grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
            {LANES.map((l) => (
              <Lane key={l.id} t={t} lane={l} />
            ))}
          </div>
          <div className="grid gap-px border-border border-t bg-border md:grid-cols-3">
            <Review t={t} id="copy" show={5.2} title="Copy · headline">
              <p className="text-fg-subtle text-xs line-through">
                Five days of talks, studios and much more
              </p>
              <p className="mt-1 font-display text-fg text-lg">Five days, open doors</p>
            </Review>
            <Review t={t} id="spanish" show={7} title={retry ? "Spanish · second try" : "Spanish"}>
              <p className="font-display text-fg text-lg">
                {retry
                  ? "Cinco días, puertas abiertas"
                  : "Cinco días de charlas, estudios abiertos…"}
              </p>
              <p className="mt-1 text-fg-muted text-xs">
                {retry ? "Shorter, fits on two lines" : "Runs to three lines on the story"}
              </p>
            </Review>
            <Review t={t} id="resize" show={8} title="Resize · 3 sizes">
              <p className="text-fg-muted">Story 1080 × 1920, square, banner 1500 × 500</p>
            </Review>
          </div>
          <span
            aria-hidden
            className="board-cursor z-10"
            style={{ left: x, top: y, opacity: t >= 8.2 && t < 18.4 ? 1 : 0 }}
          >
            <span className="board-drift" style={{ translate: `${dx * 3}px ${dy * 3}px` }}>
              <Pointer label="You" />
            </span>
          </span>
        </div>
      </div>
    </section>
  );
}
