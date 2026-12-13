"use client";

import type { Effect, Node } from "@arture/schema";
import { SegmentedControl } from "@arture/ui";
import type { ReactNode } from "react";
import type { Viewport } from "./viewport";

type Paint =
  | { t: "solid"; color: string }
  | { t: "linear" | "radial"; stops: { o: number; c: string }[]; angle?: number };
const GRADIENTS: [string, string][] = [
  ["#ff5a1f", "#ffb547"],
  ["#1f1d1a", "#5b6470"],
  ["#0f766e", "#99f6e4"],
  ["#e7d8c9", "#b4553a"],
  ["#1e3a8a", "#38bdf8"],
  ["#f43f5e", "#fda4af"],
];
const SHADOWS: { label: string; e: Effect }[] = [
  { label: "Soft", e: { t: "shadow", x: 0, y: 12, blur: 32, color: "#0000002e" } },
  { label: "Hard", e: { t: "shadow", x: 10, y: 10, blur: 0, color: "#1f1d1aff" } },
  { label: "Lift", e: { t: "shadow", x: 0, y: 4, blur: 10, color: "#0000004d" } },
];

export function Effects({
  node: n,
  vp,
  children,
}: {
  node: Node;
  vp: Viewport;
  // sections that belong between fill and effects, like the border
  children?: ReactNode;
}) {
  const set = (label: string, props: Record<string, unknown>) =>
    vp.apply(label, [{ op: "update", id: n.id, props }]);
  const effects = n.effects ?? [];
  const shadow = effects.find((e) => e.t === "shadow");
  const blur = effects.find((e) => e.t === "blur");
  const withEffect = (t: Effect["t"], e: Effect | null) => [
    ...effects.filter((x) => x.t !== t),
    ...(e ? [e] : []),
  ];
  const fill = "fills" in n ? (n.fills[0] as Paint | undefined) : undefined;

  return (
    <>
      {"fills" in n && (
        <Row title="Fill">
          <SegmentedControl
            label="Fill type"
            value={fill?.t === "solid" || !fill ? "solid" : "gradient"}
            items={[
              { value: "solid", label: "Solid" },
              { value: "gradient", label: "Gradient" },
            ]}
            onChange={(v) =>
              set("Fill", {
                fills:
                  v === "solid"
                    ? [
                        {
                          t: "solid",
                          color:
                            fill?.t === "solid" ? fill.color : (fill?.stops[0]?.c ?? "#1f1d1a"),
                        },
                      ]
                    : [
                        {
                          t: "linear",
                          angle: 90,
                          stops: [
                            { o: 0, c: GRADIENTS[0]![0] },
                            { o: 1, c: GRADIENTS[0]![1] },
                          ],
                        },
                      ],
              })
            }
          />
          {fill?.t === "solid" && (
            <label className="relative flex h-7 items-center gap-2 rounded-sm px-1 hover:bg-surface-hover focus-within:ring-1 focus-within:ring-ring">
              <span
                aria-hidden
                className="size-4 rounded-xs ring-1 ring-fg/20"
                style={{ background: fill.color }}
              />
              <input
                type="color"
                aria-label="Fill colour"
                value={fill.color.slice(0, 7)}
                onChange={(e) => set("Fill", { fills: [{ t: "solid", color: e.target.value }] })}
                className="absolute inset-0 size-full opacity-0"
              />
              <span className="font-mono text-fg-muted text-xs uppercase">
                {fill.color.slice(0, 7)}
              </span>
            </label>
          )}
          {fill && fill.t !== "solid" && (
            <>
              <div className="grid grid-cols-6 gap-1">
                {GRADIENTS.map(([a, b]) => (
                  <button
                    key={a + b}
                    type="button"
                    aria-label={`Gradient ${a} to ${b}`}
                    onClick={() =>
                      set("Gradient", {
                        fills: [
                          {
                            ...fill,
                            stops: [
                              { o: 0, c: a },
                              { o: 1, c: b },
                            ],
                          },
                        ],
                      })
                    }
                    className="h-6 rounded-xs ring-1 ring-fg/10 hover:ring-fg/40 focus-visible:outline-2 focus-visible:outline-ring"
                    style={{ background: `linear-gradient(90deg, ${a}, ${b})` }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                {fill.stops.slice(0, 2).map((s, i) => (
                  <input
                    key={s.o}
                    type="color"
                    aria-label={i ? "End colour" : "Start colour"}
                    value={s.c.slice(0, 7)}
                    onChange={(e) =>
                      set("Gradient", {
                        fills: [
                          {
                            ...fill,
                            stops: fill.stops.map((x, j) =>
                              j === i ? { ...x, c: e.target.value } : x,
                            ),
                          },
                        ],
                      })
                    }
                    className="h-6 w-8 cursor-default rounded-xs border border-border bg-transparent"
                  />
                ))}
                <Slider
                  label="Angle"
                  min={0}
                  max={360}
                  value={fill.angle ?? 90}
                  onChange={(a) => set("Gradient angle", { fills: [{ ...fill, angle: a }] })}
                />
              </div>
            </>
          )}
        </Row>
      )}
      {children}
      <Row title="Effects">
        <Slider
          label="Opacity"
          min={0}
          max={100}
          value={Math.round(n.opacity * 100)}
          onChange={(v) => set("Opacity", { opacity: v / 100 })}
        />
        <SegmentedControl
          label="Shadow"
          items={[
            { value: "None", label: "None" },
            ...SHADOWS.map((x) => ({ value: x.label, label: x.label })),
          ]}
          // a shadow set elsewhere matches no preset and leaves every option off
          value={
            shadow
              ? SHADOWS.find((x) => JSON.stringify(x.e) === JSON.stringify(shadow))?.label
              : "None"
          }
          onChange={(v) =>
            set("Shadow", {
              effects: withEffect("shadow", SHADOWS.find((x) => x.label === v)?.e ?? null),
            })
          }
        />
        <Slider
          label="Blur"
          min={0}
          max={40}
          value={blur?.t === "blur" ? blur.r : 0}
          onChange={(r) =>
            set("Blur", { effects: withEffect("blur", r ? { t: "blur", r } : null) })
          }
        />
      </Row>
    </>
  );
}

function Row({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-border border-b p-3">
      <h2 className="mb-2 font-medium text-xs">{title}</h2>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="flex flex-1 items-center gap-2 text-fg-muted text-xs">
      <span className="w-12 shrink-0">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1 min-w-0 flex-1 accent-fg"
      />
      <span className="w-7 text-right tabular-nums">{value}</span>
    </label>
  );
}
