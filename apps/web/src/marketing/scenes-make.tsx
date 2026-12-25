"use client";

import { cn } from "@arture/ui";
import { ArrowUp, Layers } from "lucide-react";
import { at } from "./at";
import { LAYERS, Poster } from "./poster";
import { Caption, Pinned, Word } from "./scene";
import { Studio } from "./studio";

const art =
  "absolute inset-x-6 top-44 bottom-52 md:top-20 md:right-10 md:bottom-12 md:left-2/5 lg:left-[36%]";
const words = "absolute right-6 bottom-8 left-6 md:right-auto md:bottom-10 md:left-10";

export function DesignScene() {
  return (
    <Pinned id="design" label="Design" className="h-scene">
      <div className="absolute top-24 left-6 md:left-10">
        <Word text="Design" />
      </div>
      <Caption n="01" word="Design" className={words}>
        One sentence in. Arture draws every shape and sets every line on the canvas, looks at the
        result, fixes what is off, and hands you the layers.
      </Caption>
      <div className={art}>
        <div style={at(0, 0.3)} className="ramp tilt h-full">
          <Studio className="h-full" />
        </div>
      </div>
    </Pinned>
  );
}

const PROMPT = "A loud gig poster for Friday's night shift";

export function PromptScene() {
  return (
    <Pinned id="prompt" label="Prompt" className="h-scene">
      <div className="absolute top-24 left-6 md:left-10">
        <Word text="Prompt" />
      </div>
      <Caption n="02" word="Prompt" className={words}>
        Describe what you need. You get real layers you can select, move and restyle, not a flat
        picture.
      </Caption>
      <div className={cn(art, "flex flex-col gap-4")}>
        <div className="flex h-14 shrink-0 items-center gap-3 rounded-md border border-border-strong bg-surface-raised pr-2 pl-5">
          <span style={at(0.04, 0.22)} className="ramp type truncate font-display text-fg text-xl">
            {PROMPT}
          </span>
          <span
            style={at(0.26, 0.03)}
            className="ramp ml-auto grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-accent-fg"
          >
            <ArrowUp size={18} strokeWidth={1.5} absoluteStrokeWidth />
          </span>
        </div>
        <div className="relative flex min-h-0 flex-1 items-center justify-center gap-6 rounded-md border border-border bg-canvas">
          <div aria-hidden className="absolute inset-0 dot-grid" />
          <ul className="relative hidden w-44 rounded-lg border border-border bg-surface-raised p-2 text-xs lg:block">
            <li className="flex h-7 items-center gap-1.5 px-1.5 font-medium text-fg-muted">
              <Layers size={12} strokeWidth={1.5} absoluteStrokeWidth /> Layers
            </li>
            {[...LAYERS].reverse().map((l) => (
              <li
                key={l.name}
                style={at(l.a, 0.05)}
                className="ramp show flex h-7 items-center rounded-sm px-1.5"
              >
                {l.name}
              </li>
            ))}
          </ul>
          <div className="relative h-5/6">
            <Poster staged className="sheet h-full" />
          </div>
          <p
            style={at(0.64, 0.06)}
            className="ramp show absolute bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-sm bg-fg px-3 py-1.5 text-bg text-xs"
          >
            7 layers. Everything stays editable.
          </p>
        </div>
      </div>
    </Pinned>
  );
}
