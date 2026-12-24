"use client";

import type { NodeOf } from "@arture/schema";
import { useEffect, useState } from "react";
import { current } from "./viewport";

type Tones = NonNullable<NodeOf<"image">["adjust"]>;
// off is the value that changes nothing, low what the far left end means. below a quarter light or
// contrast there is hardly a picture
const SLIDERS = [
  { key: "brightness", label: "Brightness", off: 1, low: 0.25 },
  { key: "contrast", label: "Contrast", off: 1, low: 0.25 },
  { key: "saturate", label: "Saturation", off: 1, low: 0 },
  { key: "gray", label: "Black and white", off: 0, low: 0 },
] as const;
type Slider = (typeof SLIDERS)[number];

const toSlider = ({ off, low }: Slider, v: number) =>
  Math.round(((v - off) / (v < off ? off - low : 1)) * 100);
const fromSlider = ({ off, low }: Slider, p: number) =>
  Math.round((off + (p / 100) * (p < 0 ? off - low : 1)) * 1000) / 1000;

export function PhotoAdjust({
  n,
  onCommit,
}: {
  n: NodeOf<"image">;
  onCommit: (label: string, p: Record<string, unknown>) => void;
}) {
  // while a slider moves, the canvas shows the change without writing it
  const [draft, setDraft] = useState<Tones | null>(null);
  useEffect(() => () => current.vp?.setPreview(n.id, null), [n.id]);
  const tones = draft ?? n.adjust ?? {};
  const move = (s: Slider, p: number) => {
    const next = { ...tones, [s.key]: fromSlider(s, p) };
    setDraft(next);
    current.vp?.setPreview(n.id, { adjust: next });
  };
  const release = () => {
    if (!draft) return;
    current.vp?.setPreview(n.id, null);
    onCommit("Adjust photo", { adjust: draft });
    setDraft(null);
  };
  const changed = SLIDERS.some((s) => (tones[s.key] ?? s.off) !== s.off);

  return (
    <div className="space-y-1 border-border border-t pt-2">
      <div className="flex h-5 items-center justify-between text-xs">
        <h3 className="font-medium">Adjust</h3>
        {changed && (
          <button
            type="button"
            onClick={() => onCommit("Reset photo", { adjust: {} })}
            className="rounded-xs px-1 text-fg-muted hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
          >
            Reset
          </button>
        )}
      </div>
      {SLIDERS.map((s) => {
        const value = Math.min(100, toSlider(s, tones[s.key] ?? s.off));
        return (
          <label key={s.key} className="flex h-6 items-center gap-2 text-fg-muted text-xs">
            <span className="w-24 shrink-0 whitespace-nowrap">{s.label}</span>
            <input
              type="range"
              min={s.off ? -100 : 0}
              max={100}
              value={value}
              onChange={(e) => move(s, Number(e.target.value))}
              onPointerUp={release}
              onKeyUp={release}
              onBlur={release}
              className="h-1 min-w-0 flex-1 accent-fg"
            />
            <span aria-hidden className="w-7 shrink-0 text-right tabular-nums">
              {value}
            </span>
          </label>
        );
      })}
    </div>
  );
}
