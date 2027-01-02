"use client";

import type { Entry } from "@arture/assets";
import { bare, readTint, tinted } from "@arture/assets/tint";
import type { NodeOf } from "@arture/schema";
import { cn } from "@arture/ui";
import { useEffect, useState } from "react";
import { fileUrl, type Lib, loadLibrary, smallUrl } from "./insert/library";
import type { Edit } from "./look-props";
import { ColorRow, Section } from "./panel-parts";

const PICTURE = /^\/assets\/library\/pictures\/solid\/([\w-]+)-(\w+)\.webp/;
const FINISHES = { glossy: "Glossy", chrome: "Metal", glassy: "Glass", holographic: "Holographic" };
// what a grey render can pass for, then plain paints
const METALS: [name: string, colour: string][] = [
  ["Silver", "#ffffff"],
  ["Gold", "#ffc45e"],
  ["Rose gold", "#f5b09c"],
  ["Copper", "#e08a5a"],
  ["Blue", "#6ea2ff"],
  ["Graphite", "#6d7078"],
];
const PAINTS: [name: string, colour: string][] = [
  ["Red", "#ff4a2e"],
  ["Orange", "#ffb400"],
  ["Green", "#14b26b"],
  ["Blue", "#2f6bff"],
  ["Violet", "#7a45ff"],
  ["Black", "#23262f"],
];

export const isRendered = (n: NodeOf<"image">) => PICTURE.test(n.asset);

// what a 3d piece is made of, and its colour
export function FinishProps({ n, edit }: { n: NodeOf<"image">; edit: Edit }) {
  const [lib, setLib] = useState<Lib | null>(null);
  useEffect(() => void loadLibrary().then(setLib, () => {}), []);
  const [, slug, finish] = PICTURE.exec(n.asset) ?? [];
  const same = Object.keys(FINISHES).flatMap((f) => lib?.byId.get(`solid:${slug}-${f}`) ?? []);
  const own = same.find((e) => e.name.endsWith(`-${finish}`));
  const colour = readTint(n.asset)?.to ?? own?.from;
  const paint = (c: string) => ({ asset: tinted(n.asset, c, own!.from!) });
  // as wide as it was, round the same middle
  const swap = (e: Entry) =>
    edit.set("Finish", {
      asset: fileUrl(e),
      h: Math.round(n.w / e.ratio),
      y: Math.round(n.y + (n.h - n.w / e.ratio) / 2),
    });
  return (
    <Section title="Finish">
      {same.length > 1 && (
        <div className="grid grid-cols-4 gap-1">
          {same.map((e) => {
            const name = FINISHES[e.name.slice(slug!.length + 1) as keyof typeof FINISHES];
            return (
              <button
                key={e.id}
                type="button"
                aria-label={name}
                aria-pressed={e === own}
                title={name}
                onClick={() => e !== own && swap(e)}
                className={cn(
                  "grid aspect-square place-items-center rounded-sm border border-border p-1 transition-colors duration-(--duration-fast) hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active",
                  e === own && "border-fg",
                )}
              >
                {/* biome-ignore lint/performance/noImgElement: small static files */}
                <img src={smallUrl(e)} alt="" className="size-full object-contain" />
              </button>
            );
          })}
        </div>
      )}
      {own?.from && colour && (
        <>
          <div className="flex gap-1.5">
            {(own.from === "#ffffff" ? METALS : PAINTS).map(([name, c]) => (
              <button
                key={name}
                type="button"
                aria-label={name}
                title={name}
                aria-pressed={colour === c}
                onClick={() => edit.set("Colour", paint(c))}
                className={cn(
                  "size-6 pointer-coarse:size-9 rounded-full ring-1 ring-fg/15 ring-inset transition-transform duration-(--duration-fast) hover:scale-110 focus-visible:outline-2 focus-visible:outline-ring",
                  colour === c && "outline-2 outline-fg outline-offset-1",
                )}
                style={{ background: c }}
              />
            ))}
          </div>
          <ColorRow
            label="Colour"
            value={colour}
            onMove={(c) => edit.show(paint(c))}
            onCommit={(c) => edit.set("Colour", paint(c))}
          />
          {colour !== own.from && (
            <button
              type="button"
              onClick={() => edit.set("Colour", { asset: bare(n.asset) })}
              className="h-7 rounded-sm px-2 text-fg-muted text-xs transition-colors duration-(--duration-fast) hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
            >
              Back to its own colour
            </button>
          )}
        </>
      )}
    </Section>
  );
}
