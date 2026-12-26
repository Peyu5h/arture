"use client";

import type { Gradient, Paint } from "@arture/schema";
import { SegmentedControl } from "@arture/ui";
import { ColorRow } from "./panel-parts";
import { DragInput, Slider } from "./slider";

type Fill = Exclude<Paint, { t: "image" }>;
const GRADIENTS: [string, string][] = [
  ["#ff5a1f", "#ffb547"],
  ["#1f1d1a", "#5b6470"],
  ["#0f766e", "#99f6e4"],
  ["#e7d8c9", "#b4553a"],
  ["#1e3a8a", "#38bdf8"],
  ["#f43f5e", "#fda4af"],
];
const pair = ([a, b]: [string, string]) => [
  { o: 0, c: a },
  { o: 1, c: b },
];

const recoloured = (g: Gradient, i: number, c: string) =>
  g.stops.map((s, j) => (j === i ? { ...s, c } : s));

// one colour or a gradient, for whatever is filled with it
export function FillControl({
  value: fill,
  typeLabel,
  colourLabel,
  onMove,
  onChange,
}: {
  value: Fill | undefined;
  typeLabel: string;
  colourLabel: string;
  // shows a fill on the canvas while a colour or an angle is looked for
  onMove: (fill: Fill) => void;
  onChange: (label: string, fill: Fill) => void;
}) {
  const gradient = (props: Partial<Gradient>, label = "Gradient") =>
    fill && fill.t !== "solid" && onChange(label, { ...fill, ...props });
  return (
    <>
      <SegmentedControl
        label={typeLabel}
        value={fill?.t === "solid" || !fill ? "solid" : "gradient"}
        items={[
          { value: "solid", label: "Solid" },
          { value: "gradient", label: "Gradient" },
        ]}
        onChange={(v) =>
          onChange(
            "Fill",
            v === "solid"
              ? {
                  t: "solid",
                  color: fill?.t === "solid" ? fill.color : (fill?.stops[0]?.c ?? "#1f1d1a"),
                }
              : { t: "linear", angle: 90, stops: pair(GRADIENTS[0]!) },
          )
        }
      />
      {fill?.t === "solid" && (
        <ColorRow
          label={colourLabel}
          value={fill.color}
          onMove={(color) => onMove({ t: "solid", color })}
          onCommit={(color) => onChange("Fill", { t: "solid", color })}
        />
      )}
      {fill && fill.t !== "solid" && (
        <>
          <div className="grid grid-cols-6 gap-1">
            {GRADIENTS.map(([a, b]) => (
              <button
                key={a + b}
                type="button"
                aria-label={`Gradient ${a} to ${b}`}
                onClick={() => gradient({ stops: pair([a, b]) })}
                className="h-6 rounded-xs ring-1 ring-fg/10 hover:ring-fg/40 focus-visible:outline-2 focus-visible:outline-ring"
                style={{ background: `linear-gradient(90deg, ${a}, ${b})` }}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            {fill.stops.slice(0, 2).map((s, i) => (
              <DragInput
                key={s.o}
                type="color"
                aria-label={i ? "End colour" : "Start colour"}
                value={s.c.slice(0, 7)}
                onMove={(c) => onMove({ ...fill, stops: recoloured(fill, i, c) })}
                onDone={(c) => gradient({ stops: recoloured(fill, i, c) })}
                className="h-6 w-8 shrink-0 cursor-default rounded-xs border border-border bg-transparent"
              />
            ))}
          </div>
          <Slider
            label="Angle"
            min={0}
            max={360}
            value={fill.angle ?? 90}
            onMove={(angle) => onMove({ ...fill, angle })}
            onChange={(angle) => gradient({ angle }, "Gradient angle")}
          />
        </>
      )}
    </>
  );
}
