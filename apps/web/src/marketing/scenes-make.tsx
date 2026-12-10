"use client";

import { cn } from "@arture/ui";
import { ArrowUp, Layers } from "lucide-react";
import Image from "next/image";
import { at } from "./at";
import { PenPath } from "./objects";
import { LAYERS, Poster } from "./poster";
import { Caption, Pinned, Word } from "./scene";
import editorDark from "./shots/editor-dark.webp";
import editorLight from "./shots/editor-light.webp";

const art = "absolute inset-x-6 top-52 bottom-56 md:top-20 md:right-10 md:bottom-12 md:left-2/5";

export function DesignScene() {
  return (
    <Pinned id="design" label="Design" className="h-scene">
      <div className="absolute top-24 left-6 md:left-10">
        <Word text="Design" />
      </div>
      <PenPath className="bottom-1/3 left-16 w-40 max-md:hidden" r={-8} />
      <Caption n="01" word="Design" className="absolute bottom-10 left-6 md:left-10">
        A fast canvas with frames, shapes, text and layers. It saves on this device as you work, and
        undo always knows what you did.
      </Caption>
      <div className={art}>
        <div style={at(0, 0.45)} className="ramp tilt flex h-full items-center">
          <div className="sheet w-full overflow-hidden rounded-lg">
            <Image
              src={editorLight}
              alt="The Arture editor"
              sizes="(min-width: 768px) 60vw, 90vw"
              className="h-auto w-full dark:hidden"
            />
            <Image
              src={editorDark}
              alt="The Arture editor"
              sizes="(min-width: 768px) 60vw, 90vw"
              className="hidden h-auto w-full dark:block"
            />
          </div>
        </div>
        <div
          style={at(0.45, 0.08)}
          className="ramp show absolute right-4 bottom-8 w-56 rounded-lg border border-border bg-surface-raised p-3 text-xs shadow-lg max-md:hidden"
        >
          <p className="font-medium text-fg-muted">Fill</p>
          <p className="mt-2 flex h-8 items-center gap-2 rounded-sm border border-ring bg-bg px-2 font-mono">
            <span className="size-4 rounded-xs bg-brand" /> #E5482A
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2 font-mono text-fg-muted">
            <span className="rounded-sm border border-border px-2 py-1.5">W 1080</span>
            <span className="rounded-sm border border-border px-2 py-1.5">H 1350</span>
          </div>
        </div>
        <p
          style={at(0.55, 0.08)}
          className="ramp show absolute top-4 left-4 flex h-8 items-center gap-2 rounded-full border border-border bg-surface-raised px-3 text-xs shadow-md"
        >
          <span className="size-1.5 rounded-full bg-success" /> Saved on this device
        </p>
      </div>
    </Pinned>
  );
}

const PROMPT = "A warm poster for the Diwali sale at my bakery";

export function PromptScene() {
  return (
    <Pinned id="prompt" label="Prompt" className="h-scene">
      <div className="absolute top-24 left-6 md:left-10">
        <Word text="Prompt" />
      </div>
      <Caption
        n="02"
        word="Prompt"
        tag="Agent in preview"
        className="absolute bottom-10 left-6 md:left-10"
      >
        Describe what you need. The agent drafts it in real layers you can select, move and restyle,
        not a flat picture.
      </Caption>
      <div className={cn(art, "flex flex-col gap-4")}>
        <div className="flex h-14 shrink-0 items-center gap-3 rounded-xl border border-border-strong bg-surface-raised pr-2 pl-5 shadow-lg">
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
        <div className="relative flex min-h-0 flex-1 items-center justify-center gap-6 rounded-xl border border-border bg-canvas">
          <div aria-hidden className="absolute inset-0 dot-grid" />
          <ul className="relative hidden w-44 rounded-lg border border-border bg-surface-raised p-2 text-xs shadow-md lg:block">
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
            className="ramp show absolute bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-fg px-3 py-1.5 text-bg text-xs"
          >
            Agent drafted 7 layers. Everything stays editable.
          </p>
        </div>
      </div>
    </Pinned>
  );
}
