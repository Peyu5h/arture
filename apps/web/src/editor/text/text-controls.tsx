"use client";

import type { NodeOf } from "@arture/schema";
import { cn } from "@arture/ui";
import { Bold, Italic, Minus, Plus, Underline } from "lucide-react";
import { FontPicker } from "../font-picker";
import type { Viewport } from "../viewport";
import { useTextStyle } from "./use-text-style";

const ic = { size: 15, strokeWidth: 1.5, absoluteStrokeWidth: true } as const;

export function TextControls({ vp, n, btn }: { vp: Viewport; n: NodeOf<"text">; btn: string }) {
  const { cur, editing, style } = useTextStyle(vp, n);
  const size = (k: number) =>
    style("Text size", (r) => ({
      size: Math.max(4, Math.round((editing ? cur.size : r.size) * k)),
    }));
  const toggle = (key: "italic" | "underline", label: string) =>
    style(label, () => ({ [key]: !cur[key] }));
  const bold = cur.weight >= 600;
  const flag = (on: boolean) =>
    cn(btn, on && "bg-surface-active text-fg", !editing && "max-sm:hidden");

  return (
    <>
      <label className={cn(btn, "relative")} title="Text colour">
        <span className="size-4 rounded-full ring-1 ring-fg/25" style={{ background: cur.color }} />
        <input
          type="color"
          aria-label="Text colour"
          value={cur.color.slice(0, 7)}
          onChange={(e) => style("Text colour", () => ({ color: e.target.value }))}
          className="absolute inset-0 size-full opacity-0"
        />
      </label>
      <FontPicker
        value={cur.font}
        onPick={(f) => style("Font", () => ({ font: f.family, weight: f.weight }))}
      />
      <button
        type="button"
        aria-label="Smaller text"
        className={btn}
        onClick={() => size(1 / 1.15)}
      >
        <Minus {...ic} />
      </button>
      <span className="w-8 shrink-0 text-center text-xs tabular-nums">{Math.round(cur.size)}</span>
      <button type="button" aria-label="Larger text" className={btn} onClick={() => size(1.15)}>
        <Plus {...ic} />
      </button>
      <span className="mx-0.5 h-5 w-px shrink-0 bg-border" />
      <button
        type="button"
        aria-label="Bold"
        aria-pressed={bold}
        className={flag(bold)}
        onClick={() => style("Bold", () => ({ weight: bold ? 400 : 700 }))}
      >
        <Bold {...ic} />
      </button>
      <button
        type="button"
        aria-label="Italic"
        aria-pressed={cur.italic}
        className={flag(!!cur.italic)}
        onClick={() => toggle("italic", "Italic")}
      >
        <Italic {...ic} />
      </button>
      <button
        type="button"
        aria-label="Underline"
        aria-pressed={cur.underline}
        className={flag(!!cur.underline)}
        onClick={() => toggle("underline", "Underline")}
      >
        <Underline {...ic} />
      </button>
    </>
  );
}
