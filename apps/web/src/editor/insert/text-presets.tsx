"use client";

import { FONTS } from "@arture/templates";
import { cn } from "@arture/ui";

type Font = keyof typeof FONTS;
export type TextPreset = {
  label: string;
  text: string;
  font: Font;
  size: number;
  w: number;
  spacing?: number;
  italic?: boolean;
  upper?: boolean;
};

// pairings people reach for first; sizes are for a 1080 wide page and scale with it
export const PRESETS: readonly TextPreset[] = [
  { label: "Heading", text: "Add a heading", font: "grotesk", size: 96, w: 720 },
  { label: "Subheading", text: "Add a subheading", font: "sans", size: 48, w: 600 },
  { label: "Body", text: "Add a little bit of body text", font: "sans", size: 28, w: 520 },
  { label: "Editorial", text: "Slow mornings", font: "serif", size: 120, w: 720 },
  {
    label: "Italic accent",
    text: "and other stories",
    font: "soft",
    size: 72,
    w: 640,
    italic: true,
  },
  { label: "Poster", text: "BIG NEWS", font: "poster", size: 180, w: 720 },
  { label: "Display wide", text: "VERSION TWO", font: "wide", size: 88, w: 820 },
  { label: "Label", text: "VOL. 04  /  2026", font: "mono", size: 24, w: 420, spacing: 2 },
];

export function TextPresets({ onPick }: { onPick: (p: TextPreset) => void }) {
  return (
    <div className="space-y-1 p-2">
      {PRESETS.map((p) => (
        <button
          key={p.label}
          type="button"
          onClick={() => onPick(p)}
          className={cn(
            "block w-full overflow-hidden rounded-sm border border-border px-3 py-2.5 text-left transition-colors duration-(--duration-fast) hover:border-border-strong hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active",
          )}
        >
          <span
            className="block truncate text-fg leading-tight"
            style={{
              fontFamily: `"${FONTS[p.font].family}"`,
              fontWeight: FONTS[p.font].weight,
              fontStyle: p.italic ? "italic" : undefined,
              fontSize: Math.min(30, Math.max(13, p.size / 3.4)),
              letterSpacing: p.spacing ? `${p.spacing / 20}em` : undefined,
            }}
          >
            {p.text}
          </span>
          <span className="mt-1 block text-fg-subtle text-xs">
            {p.label} · {FONTS[p.font].family}
          </span>
        </button>
      ))}
    </div>
  );
}

export function textOps(p: TextPreset, pageId: string, cx: number, cy: number, scale: number) {
  const size = Math.round(p.size * scale);
  const w = Math.round(p.w * scale);
  const h = Math.round(size * 1.2);
  return [
    {
      op: "create" as const,
      id: "tmp_1",
      type: "text",
      parentId: pageId,
      props: {
        name: p.label,
        x: Math.round(cx - w / 2),
        y: Math.round(cy - h / 2),
        w,
        h,
        runs: [
          {
            text: p.text,
            font: FONTS[p.font].family,
            weight: FONTS[p.font].weight,
            size,
            color: "#1f1d1a",
            italic: p.italic,
            spacing: p.spacing,
          },
        ],
        align: "center",
        lineHeight: 1.1,
        autoSize: "height",
      },
    },
  ];
}
