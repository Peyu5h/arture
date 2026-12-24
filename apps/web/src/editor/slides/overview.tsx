"use client";

import { Button } from "@arture/ui";
import { Plus, X } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Viewport } from "../viewport";
import { addSlide } from "./ops";
import { SlideItem } from "./slide-item";
import { useSlides } from "./use-slides";

const ic = { size: 16, strokeWidth: 1.5, absoluteStrokeWidth: true } as const;

// every slide at once, over the canvas and its panels
export function Overview({
  vp,
  page,
  onClose,
}: {
  vp: Viewport;
  page: string;
  onClose: () => void;
}) {
  const set = useSlides(vp, page, {
    onEnter: onClose,
    columns: () =>
      getComputedStyle(set.box.current!).getPropertyValue("grid-template-columns").split(" ")
        .length,
  });
  const root = useRef<HTMLElement>(null);
  // what it covers is out of reach until it closes, and then the open slide has the focus
  useEffect(() => {
    const open = (el: ParentNode) => el.querySelector<HTMLElement>("ol [aria-current]")?.focus();
    const main = root.current!.closest("main")!;
    const all = [...main.parentElement!.children, ...main.children] as HTMLElement[];
    const under = all.filter((el) => el !== main && el !== root.current);
    for (const el of under) el.inert = true;
    open(root.current!);
    return () => {
      for (const el of under) el.inert = false;
      open(main);
    };
  }, []);
  return (
    <section
      ref={root}
      aria-label="All slides"
      onKeyDown={(e) => {
        if (e.key !== "Escape" || e.defaultPrevented) return;
        e.stopPropagation();
        onClose();
      }}
      className="absolute inset-0 z-30 flex flex-col bg-canvas"
    >
      <header className="flex h-12 shrink-0 items-center gap-2 border-border border-b bg-surface px-3 sm:px-6">
        <h2 className="font-medium text-sm">All slides</h2>
        <span className="text-fg-subtle text-xs tabular-nums">
          {set.sel.length > 1 ? `${set.sel.length} of ${set.slides.length}` : set.slides.length}
        </span>
        <span className="flex-1" />
        <Button variant="ghost" onClick={() => addSlide(vp, page)}>
          <Plus {...ic} />
          Add slide
        </Button>
        <Button variant="ghost" size="icon" aria-label="Close all slides" onClick={onClose}>
          <X {...ic} />
        </Button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-6">
        <ol
          ref={set.box}
          onKeyDown={set.onKeyDown}
          className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-x-4 gap-y-3 sm:grid-cols-[repeat(auto-fill,minmax(220px,1fr))]"
        >
          {set.slides.map((s, i) => (
            <SlideItem key={s.id} vp={vp} set={set} slide={s} n={i + 1} big onOpen={onClose} />
          ))}
        </ol>
      </div>
    </section>
  );
}
