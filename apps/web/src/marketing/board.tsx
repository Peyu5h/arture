"use client";

import { cn } from "@arture/ui";
import { DrawnCheck, Mascot, type Mood, Shimmer, Spinner } from "@arture/ui/agent";
import { useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import {
  BrandCard,
  DeckArt,
  Frame,
  NoteArt,
  on,
  PosterArt,
  ReelArt,
  SheetArt,
  span,
} from "./board-art";
import { Pointer } from "./pointer";

const LOOP = 24;
const DONE = 21;
const PROMPT = "Launch kit for Design Week Mumbai: poster, deck, press note, budget and a reel";

// [start, end, label, meta, frame box in cqw of the canvas, art]
const STEPS = [
  [4.6, 7.4, "Poster", "1080 × 1350", [3, 4, 19, 23.75], PosterArt],
  [7.6, 10.2, "Slide deck", "3 slides", [25, 4, 30, 16.9], DeckArt],
  [10.4, 12.8, "Press note", "240 words", [58, 4, 13, 17.3], NoteArt],
  [13, 15.6, "Budget sheet", "₹4,20,000", [25, 24.5, 30, 21.5], SheetArt],
  [15.8, 18.8, "Reel", "15 s · 9:16", [58, 24.5, 13, 23.1], ReelArt],
] as const;

// where the agent's cursor points, in cqw of the canvas
const AGENT: Path = [
  [3.4, 12, 38],
  [3.9, 17, 42],
  [4.6, 8, 8],
  [5.3, 17, 11],
  [5.8, 7, 17],
  [6.4, 9, 23],
  [6.9, 10, 26],
  [7.6, 29, 7],
  [8.3, 32, 12],
  [8.9, 34, 15],
  [9.3, 46, 12],
  [9.9, 51, 17],
  [10.4, 61, 7],
  [11, 64, 11],
  [11.8, 66, 14],
  [12.4, 63, 18],
  [13, 29, 28],
  [13.6, 40, 33],
  [14.4, 49, 38],
  [15.2, 52, 44],
  [15.8, 61, 28],
  [16.6, 64, 40],
  [17.2, 60, 46],
  [18.2, 68, 46],
  [19, 52, 48],
];
// the person, in cqw of the whole board
const YOU: Path = [
  [0, 16, 49],
  [3.2, 52, 36],
  [19.4, 4.6, 41.6],
  [20.9, 40, 30],
];

type Path = [number, number, number][];
const at = (path: Path, t: number) => path.reduce((p, s) => (t >= s[0] ? s : p));

// one clock for the board, paused off screen; reduced motion shows the finished board
function useClock(el: React.RefObject<HTMLElement | null>) {
  const still = useReducedMotion();
  const seen = useInView(el, { margin: "0px 0px -15% 0px" });
  const [t, setT] = useState(0);
  useEffect(() => {
    if (still || !seen) return;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;
      setT((v) => (v + dt) % LOOP);
    }, 50);
    return () => clearInterval(id);
  }, [still, seen]);
  return still ? DONE : t;
}

function mood(t: number): [Mood, string] {
  if (t < 3.2) return ["idle", "Ready when you are"];
  if (t < 4.4) return ["thinking", "Reading your brand kit"];
  const s = STEPS.find(([a, b]) => t >= a - 0.2 && t < b);
  if (s) return ["working", `Building the ${s[2].toLowerCase()}`];
  if (t < 18.8) return ["working", "Planning"];
  if (t < 20.6) return ["asking", "Waiting for your review"];
  return ["happy", "Approved and saved"];
}

function Panel({ t }: { t: number }) {
  const [m, status] = mood(t);
  const typed = t >= 3.2 ? "" : PROMPT.slice(0, Math.round(span(t, 0.5, 3) * PROMPT.length));
  const approved = t >= 20.6;
  return (
    <div className="flex h-full flex-col border-border border-r bg-surface text-[1.02cqw]">
      <div className="flex items-center gap-[0.7cqw] border-border border-b px-[1.2cqw] py-[0.9cqw]">
        <Mascot mood={m} size={30} className="size-[2.5cqw]" />
        <div className="leading-tight">
          <p className="font-medium text-fg">Arture</p>
          <Shimmer active={m === "thinking" || m === "working"} className="text-[0.8cqw]">
            {status}
          </Shimmer>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-[0.9cqw] overflow-hidden p-[1.2cqw]">
        <p
          className="bit ml-auto max-w-[85%] rounded-[0.5cqw] bg-surface-raised px-[0.8cqw] py-[0.5cqw] text-fg leading-snug ring-1 ring-border"
          {...on(t, 3.2)}
        >
          {PROMPT}
        </p>
        <p className="bit flex items-center gap-[0.5cqw] text-fg-muted" {...on(t, 3.4)}>
          {t >= 4.4 ? (
            <DrawnCheck className="size-[0.9cqw] text-success" />
          ) : (
            <Spinner className="size-[0.9cqw]" />
          )}
          Read brand kit · Studio Lumen
        </p>
        <ol className="bit flex flex-col gap-[0.55cqw]" {...on(t, 4.4)}>
          {STEPS.map(([a, b, label, meta]) => (
            <li key={label} className="flex items-center gap-[0.5cqw]">
              {t >= b ? (
                <DrawnCheck className="size-[0.9cqw] text-success" />
              ) : t >= a ? (
                <Spinner className="size-[0.9cqw] text-fg" />
              ) : (
                <span className="size-[0.9cqw] rounded-full border border-border-strong" />
              )}
              <span className={cn(t >= a ? "text-fg" : "text-fg-subtle")}>{label}</span>
              <span className="ml-auto font-mono text-[0.7cqw] text-fg-subtle">{meta}</span>
            </li>
          ))}
        </ol>
        <div
          className="bit mt-auto rounded-[0.4cqw] border border-border bg-bg p-[0.9cqw]"
          {...on(t, 18.8)}
        >
          <p className="text-fg">
            {approved ? "Saved to Launch kit" : "5 drafts ready for review"}
          </p>
          <p className="mt-[0.2cqw] text-[0.75cqw] text-fg-muted">
            {approved ? "Every layer stays editable." : "Nothing is published until you say so."}
          </p>
          <div className="mt-[0.7cqw] flex gap-[0.5cqw] text-[0.8cqw]">
            <span
              className={cn(
                "rounded-[0.3cqw] bg-accent px-[0.8cqw] py-[0.35cqw] font-medium text-accent-fg transition-transform duration-150",
                t >= 20.3 && t < 20.6 && "scale-95",
              )}
            >
              {approved ? "Approved" : "Approve all"}
            </span>
            <span className="rounded-[0.3cqw] px-[0.8cqw] py-[0.35cqw] text-fg-muted ring-1 ring-border">
              Review each
            </span>
          </div>
        </div>
      </div>
      <div className="m-[1.2cqw] mt-0 flex items-center gap-[0.5cqw] rounded-[0.4cqw] border border-border-strong bg-bg py-[0.45cqw] pr-[0.45cqw] pl-[0.8cqw]">
        <span className="min-w-0 flex-1 truncate text-fg">
          {typed || <span className="text-fg-subtle">Describe what to make</span>}
          {t < 3.2 && t > 0.4 && <span className="board-caret" />}
        </span>
        <span
          className={cn(
            "grid size-[1.8cqw] place-items-center rounded-[0.3cqw] transition-colors",
            typed ? "bg-accent text-accent-fg" : "bg-surface-raised text-fg-subtle",
          )}
        >
          <svg viewBox="0 0 16 16" aria-hidden className="size-[0.9cqw]">
            <path d="M8 13V3M4 7l4-4 4 4" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </span>
      </div>
    </div>
  );
}

// the hero board: you brief it once, the agent builds a whole launch kit, you approve
export function Board({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const t = useClock(ref);
  const shown = t >= 0.5 && t < 22.6;
  const [, ax, ay] = at(AGENT, t);
  const [, yx, yy] = at(YOU, t);
  return (
    <div
      ref={ref}
      role="img"
      aria-label="Arture's agent turns one brief into a poster, a slide deck, a press note, a budget sheet and a reel, then waits for approval"
      className={cn("board relative select-none", className)}
    >
      <div className="absolute inset-0 grid grid-cols-[26cqw_1fr] overflow-hidden rounded-[0.6cqw] border border-border bg-bg">
        <Panel t={t} />
        <div className="board-grid relative">
          <div
            className="absolute inset-0 transition-opacity duration-500"
            style={{ opacity: shown ? 1 : 0 }}
          >
            <BrandCard t={t} />
            {STEPS.map(([a, b, label, meta, box, Art], i) => (
              <Frame
                key={label}
                t={t}
                a={a}
                b={b}
                ok={20.6 + i * 0.12}
                label={label}
                meta={meta}
                box={box}
              >
                <Art t={t} />
              </Frame>
            ))}
            <span
              className="board-cursor"
              style={{ left: `${ax}cqw`, top: `${ay}cqw`, opacity: t >= 3.4 && t < 21.5 ? 1 : 0 }}
            >
              <Pointer label="Arture" agent />
            </span>
          </div>
        </div>
      </div>
      <span
        className="board-cursor z-10"
        style={{ left: `${yx}cqw`, top: `${yy}cqw`, opacity: shown ? 1 : 0 }}
      >
        <Pointer label="You" />
      </span>
    </div>
  );
}
