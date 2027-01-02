"use client";

import { type Chunk, type Entry, type SetInfo, SHAPES } from "@arture/assets";
import { cn } from "@arture/ui";
import { useEffect, useState } from "react";
import { DRAG_TYPE } from "./drag";
import { loadChunk, smallUrl } from "./library";

function useChunk(e: Entry) {
  const [chunk, setChunk] = useState<Chunk | null>(null);
  useEffect(() => {
    if (e.chunk < 0) return;
    let live = true;
    loadChunk(e.set, e.chunk).then(
      (c) => live && setChunk(c),
      () => {},
    );
    return () => {
      live = false;
    };
  }, [e.set, e.chunk]);
  return chunk?.[e.name];
}

function Preview({ e, vb, cover }: { e: Entry; vb: number; cover: boolean }) {
  const mono = useChunk(e);
  if (e.kind === "shape") {
    const s = SHAPES.find((x) => x.name === e.name)!;
    return (
      <svg viewBox="-4 -4 108 108" className="size-full" aria-hidden>
        <path
          d={s.d}
          fillRule={s.evenodd ? "evenodd" : "nonzero"}
          fill={s.stroke ? "none" : "currentColor"}
          stroke={s.stroke ? "currentColor" : "none"}
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (e.style === "color")
    return (
      // biome-ignore lint/performance/noImgElement: static svg files, next/image adds nothing
      <img
        src={smallUrl(e)}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        className={cn("size-full", cover ? "rounded-xs object-cover" : "object-contain")}
      />
    );
  if (!mono) return <span className="block size-full animate-pulse rounded-xs bg-surface-hover" />;
  const [mode, d, width, evenodd, w = vb, h = vb] = mono;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="size-full" aria-hidden>
      <path
        d={d}
        fillRule={evenodd ? "evenodd" : "nonzero"}
        fill={mode === "f" ? "currentColor" : "none"}
        stroke={mode === "s" ? "currentColor" : "none"}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Tile({
  e,
  set,
  big,
  wide,
  onPick,
}: {
  e: Entry;
  set: SetInfo | undefined;
  big?: boolean;
  wide?: boolean;
  onPick: (e: Entry) => void;
}) {
  const label = e.name.replaceAll("-", " ");
  const cover = e.style === "color" && e.use.startsWith("background");
  return (
    <button
      type="button"
      title={set?.credit ? `${label}, from ${set.credit}, ${set.licence}` : label}
      aria-label={`Add ${label}`}
      draggable
      onDragStart={(ev) => {
        ev.dataTransfer.setData(DRAG_TYPE, e.id);
        ev.dataTransfer.effectAllowed = "copy";
      }}
      onClick={() => onPick(e)}
      className={cn(
        "grid min-h-0 grid-cols-1 grid-rows-1 place-items-center rounded-[8px] text-fg/85 transition-colors duration-(--duration-fast) hover:bg-a-4 hover:text-fg focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 active:bg-a-5",
        wide ? "aspect-5/2" : "aspect-square",
        cover ? "p-1" : big ? "p-2.5" : "p-3",
        // black line work needs paper under it in the dark theme
        e.set === "doodles" && "p-1 dark:bg-fg/85 dark:hover:bg-fg/95",
      )}
    >
      <Preview e={e} vb={set?.vb ?? 100} cover={cover} />
    </button>
  );
}
