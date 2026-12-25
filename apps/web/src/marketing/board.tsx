"use client";

import { cn } from "@arture/ui";
import { DrawnCheck, Mascot, Shimmer, Spinner } from "@arture/ui/agent";
import { ArrowUp } from "lucide-react";
import { type CSSProperties, type ReactNode, useCallback, useState } from "react";
import { DeckArt, NoteArt, ReelArt, SheetArt } from "./board-art";
import { build, COLOURS, DONE, PIECES, PROMPT, type View } from "./board-script";
import { BASS, CREAM, GOLD, INK, Jazz } from "./jazz";
import { Pointer } from "./pointer";
import { useScript } from "./script";

const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };

const ART: Record<(typeof PIECES)[number]["id"], ReactNode> = {
  poster: (
    <>
      <Jazz className="kit-art" />
      <svg viewBox="0 0 1080 1350" aria-hidden className="kit-art">
        <path
          data-s="bass-line"
          d={BASS}
          fill="none"
          stroke="var(--kit)"
          strokeWidth="8"
          pathLength={1}
          strokeDasharray="1"
          opacity={0}
        />
      </svg>
    </>
  ),
  deck: <DeckArt />,
  note: <NoteArt />,
  sheet: <SheetArt />,
  reel: <ReelArt />,
};

function Panel({ view }: { view: View }) {
  const busy = view.mood === "working" || view.mood === "looking";
  return (
    <div className="board-panel">
      <div className="flex items-center gap-2.5">
        <Mascot mood={view.mood} held="pencil" size={34} className="shrink-0" />
        <div className="min-w-0">
          <p className="font-medium text-fg text-sm leading-tight">Arture</p>
          <Shimmer active={busy} className="block truncate text-xs">
            {view.say}
          </Shimmer>
        </div>
      </div>
      <p
        data-s="sent"
        className="mt-4 rounded-md bg-surface-raised px-3 py-2 text-fg text-xs leading-relaxed ring-1 ring-border max-md:hidden"
      >
        {PROMPT}
      </p>
      <ol data-s="steps" className="mt-4 space-y-2.5 text-xs max-md:hidden">
        {PIECES.map((p, i) => (
          <li key={p.id} className="flex items-center gap-2">
            {view.step > i ? (
              <DrawnCheck className="size-3.5 shrink-0 text-success" />
            ) : view.step === i ? (
              <Spinner className="size-3.5 shrink-0 text-fg" />
            ) : (
              <span className="size-3.5 shrink-0 rounded-full border border-border-strong" />
            )}
            <span className={view.step >= i ? "text-fg" : "text-fg-subtle"}>{p.name}</span>
            <span className="ml-auto truncate font-mono text-2xs text-fg-subtle max-lg:hidden">
              {p.meta}
            </span>
          </li>
        ))}
      </ol>
      <p
        data-s="box"
        className="mt-auto flex min-h-16 items-end gap-2 rounded-md border border-border-strong bg-bg p-2 pl-3 text-xs max-md:hidden"
      >
        <span className="min-w-0 flex-1 self-start pt-1 leading-relaxed">
          <span data-s="typed" className={cn("text-fg", view.mood === "typing" && "caret")} />
          {view.step >= 0 && <span className="text-fg-subtle">Ask for a change</span>}
        </span>
        <span
          data-s="send"
          className="grid size-7 shrink-0 place-items-center rounded-sm bg-accent text-accent-fg transition-[scale] data-pressed:scale-92"
        >
          <ArrowUp {...icon} />
        </span>
      </p>
    </div>
  );
}

function Brand({ live }: { live: boolean }) {
  return (
    <div data-s="brand" data-live={live || undefined} className="kit-brand">
      <p className="flex justify-between gap-2 text-2xs text-fg-muted">
        Brand kit <span className="truncate text-fg-subtle">The Lantern Hall</span>
      </p>
      <div className="flex min-h-5 flex-1 gap-1">
        {[INK, "var(--kit)", GOLD, CREAM].map((c, i) => (
          <span
            key={c}
            data-s={i === 1 ? "swatch" : undefined}
            className="flex-1 rounded-xs ring-1 ring-a-5"
            style={{ background: c }}
          />
        ))}
      </div>
      <span data-s="colours" className="kit-colours" style={{ opacity: 0 }}>
        {COLOURS.map((c, i) => (
          <i key={c} data-s={`colour-${i}`} style={{ background: c }} />
        ))}
      </span>
    </div>
  );
}

// the hero board: one sentence becomes a whole kit, drawn in front of you, and one colour
// changes all of it
export function Board({ className }: { className?: string }) {
  const [view, setView] = useState<View>(DONE);
  const show = useCallback((v: Partial<View>) => setView((was) => ({ ...was, ...v })), []);
  const root = useScript((s) => build(s, show), { amount: 0.25 });
  return (
    <div
      ref={root}
      role="img"
      aria-label="From one sentence Arture makes a jazz poster, slides, a press note, a budget and a reel; then one colour change updates all five"
      className={cn("board select-none", className)}
    >
      <Panel view={view} />
      <div data-s="canvas" className="board-canvas">
        <div data-s="kit" className="kit" style={{ "--kit": COLOURS[0] } as CSSProperties}>
          {PIECES.map((p) => (
            <figure key={p.id} className={`kit-${p.id}`}>
              <figcaption className="kit-name" data-live={view.live === p.id || undefined}>
                {p.name}
              </figcaption>
              <div
                data-s={`frame-${p.id}`}
                data-live={view.live === p.id || undefined}
                className="kit-frame"
              >
                {ART[p.id]}
              </div>
            </figure>
          ))}
          <Brand live={view.live === "brand"} />
        </div>
      </div>
      <span data-s="agent" className="studio-cursor" style={{ opacity: 0 }}>
        <Pointer label="Arture" agent />
      </span>
      <span data-s="you" className="studio-cursor" style={{ opacity: 0 }}>
        <Pointer label="You" />
      </span>
    </div>
  );
}
