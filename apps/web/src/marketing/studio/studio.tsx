"use client";

import { cn } from "@arture/ui";
import { DrawnCheck, Mascot, Shimmer, Spinner } from "@arture/ui/agent";
import { Frame, MousePointer2, PenTool, Image as Photo, Type } from "lucide-react";
import { useCallback, useState } from "react";
import { AskBox } from "../ask-box";
import { Pointer } from "../pointer";
import { useScript } from "../script";
import { Side } from "./side";
import type { View, Work } from "./work";

const ICONS = { move: MousePointer2, frame: Frame, pen: PenTool, text: Type, photo: Photo };
const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };

// the editor at work: arture draws a real poster from its brief, checks it, and hands it over
export function Studio({ work, className }: { work: Work; className?: string }) {
  const [view, setView] = useState<View>(work.done);
  const show = useCallback((v: Partial<View>) => setView((was) => ({ ...was, ...v })), []);
  const root = useScript((s) => work.draw(s, show), { speed: 1.2 });
  // its eyes stay on whoever is working
  const eyes = () =>
    root.current?.querySelector(`[data-s=${view.step < work.steps.length ? "agent" : "you"}]`);
  const busy = view.mood === "working" || view.mood === "looking" || view.mood === "thinking";

  return (
    <div
      ref={root}
      role="img"
      aria-label={work.alt}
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
          {work.brief}
        </p>
        <ol className="mt-4 space-y-2.5 text-xs max-md:hidden">
          {work.steps.map((step, i) => (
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
        <AskBox about={work.parts.find((p) => p.id === view.picked)?.name} />
      </header>

      <div data-s="canvas" className="studio-canvas">
        <div className="studio-tools">
          {work.tools.map((t) => {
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
            <work.Art />
            <span data-s="guide" className="studio-guide" style={{ opacity: 0 }} />
            <span data-s="scan" className="studio-scan" style={{ opacity: 0 }} />
          </div>
          <div className="studio-over">{work.Over && <work.Over />}</div>
          <span data-s="pick" className="studio-pick" style={{ opacity: 0 }}>
            <Handles />
          </span>
          <span data-s="bar" className="studio-bar" style={{ opacity: 0 }}>
            {work.swatches.map((c, i) => (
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

      <Side parts={work.parts} view={view} />

      <span data-s="agent" className="studio-cursor">
        <Pointer label="Arture" agent />
      </span>
      <span data-s="you" className="studio-cursor">
        <Pointer label="You" />
      </span>
    </div>
  );
}

export function Handles() {
  return ["-top-1 -left-1", "-top-1 -right-1", "-bottom-1 -left-1", "-right-1 -bottom-1"].map(
    (at) => <i key={at} className={cn("handle", at)} />,
  );
}
