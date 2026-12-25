"use client";

import { cn } from "@arture/ui";
import { DrawnCheck, Mascot, Shimmer, Spinner } from "@arture/ui/agent";
import { Frame, MousePointer2, Image as Photo, Type } from "lucide-react";
import { useCallback, useState } from "react";
import { LoopPoster } from "./loop-poster";
import { Pointer } from "./pointer";
import { useScript } from "./script";
import { DONE, draw, STEPS, SWATCHES, TOOLS, type View } from "./studio-script";
import { StudioSide } from "./studio-side";

const ICONS = { move: MousePointer2, frame: Frame, text: Type, photo: Photo };
const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };
const SHOE = { left: "6.57%", top: "16.96%", width: "95.37%", height: "43.63%" };
export const BRIEF =
  "A loud launch poster for our new running shoe, Loop. Less shoe, more go. Out 14 March.";

// the editor at work: arture draws a real poster from its brief, checks it, and hands it over
export function Studio({ className }: { className?: string }) {
  const [view, setView] = useState<View>(DONE);
  const show = useCallback((v: Partial<View>) => setView((was) => ({ ...was, ...v })), []);
  const root = useScript((s) => draw(s, show));
  // its eyes stay on whoever is working
  const eyes = () =>
    root.current?.querySelector(`[data-s=${view.step < STEPS.length ? "agent" : "you"}]`);
  const busy = view.mood === "working" || view.mood === "looking" || view.mood === "thinking";

  return (
    <div
      ref={root}
      role="img"
      aria-label="Arture makes a shoe launch poster from one sentence: it stacks the name, cuts the shoe out of its photo, hangs it on a letter, lifts the light, checks the result and hands over editable layers"
      className={cn("studio relative select-none overflow-hidden rounded-md", className)}
    >
      <header className="studio-chat">
        <div className="flex items-center gap-2.5">
          <Mascot mood={view.mood} watch={eyes} size={34} className="shrink-0" />
          <div className="min-w-0">
            <p className="font-medium text-fg text-sm leading-tight">Arture</p>
            <Shimmer active={busy} className="block truncate text-xs">
              {view.say}
            </Shimmer>
          </div>
        </div>
        <p className="mt-4 rounded-md bg-surface-raised px-3 py-2 text-fg text-xs leading-relaxed ring-1 ring-border max-md:hidden">
          {BRIEF}
        </p>
        <ol className="mt-4 space-y-2.5 text-xs max-md:hidden">
          {STEPS.map((step, i) => (
            <li key={step} className="flex items-center gap-2">
              {view.step > i ? (
                <DrawnCheck className="size-3.5 shrink-0 text-success" />
              ) : view.step === i ? (
                <Spinner className="size-3.5 shrink-0 text-fg" />
              ) : (
                <span className="size-3.5 shrink-0 rounded-full border border-border-strong" />
              )}
              <span className={cn("truncate", view.step >= i ? "text-fg" : "text-fg-subtle")}>
                {step}
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-auto flex h-9 items-center rounded-md border border-border-strong px-3 text-fg-subtle text-xs max-md:hidden">
          Ask for a change
        </p>
      </header>

      <div data-s="canvas" className="studio-canvas">
        <div className="studio-tools">
          {TOOLS.map((t) => {
            const Icon = ICONS[t];
            return (
              <span
                key={t}
                data-s={`tool-${t}`}
                className={cn(
                  "grid size-7 place-items-center rounded-sm transition-colors duration-150 data-pressed:bg-surface-active",
                  view.tool === t ? "bg-accent text-accent-fg" : "text-fg-muted",
                )}
              >
                <Icon {...icon} />
              </span>
            );
          })}
        </div>
        <div className="studio-room">
          <span data-s="mark" className="studio-mark" style={{ opacity: 0 }}>
            <i className="absolute -bottom-5 right-0 rounded-xs bg-selection px-1 font-mono text-2xs text-white not-italic">
              1080 × 1350
            </i>
          </span>
          <div data-s="sheet" className="studio-sheet">
            <LoopPoster />
            <span data-s="guide" className="studio-guide" style={{ opacity: 0 }} />
            <span data-s="scan" className="studio-scan" style={{ opacity: 0 }} />
          </div>
          <div className="studio-over">
            <span data-s="turned" className="studio-pick-turned" style={{ ...SHOE, opacity: 0 }}>
              <Handles />
            </span>
          </div>
          <span data-s="pick" className="studio-pick" style={{ opacity: 0 }}>
            <Handles />
          </span>
          <span data-s="bar" className="studio-bar" style={{ opacity: 0 }}>
            {SWATCHES.map((c, i) => (
              <i
                key={c}
                data-s={`swatch-${i}`}
                className="size-5 rounded-xs ring-1 ring-a-5"
                style={{ background: c }}
              />
            ))}
          </span>
        </div>
      </div>

      <StudioSide view={view} />

      <span data-s="agent" className="studio-cursor">
        <Pointer label="Arture" agent />
      </span>
      <span data-s="you" className="studio-cursor">
        <Pointer label="You" />
      </span>
    </div>
  );
}

function Handles() {
  return ["-top-1 -left-1", "-top-1 -right-1", "-bottom-1 -left-1", "-right-1 -bottom-1"].map(
    (at) => <i key={at} className={cn("handle", at)} />,
  );
}
