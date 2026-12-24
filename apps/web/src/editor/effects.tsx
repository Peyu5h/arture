"use client";

import type { Effect, Node } from "@arture/schema";
import { SegmentedControl } from "@arture/ui";
import type { ReactNode } from "react";
import { FillControl } from "./fill";
import { Slider } from "./slider";
import type { Viewport } from "./viewport";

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
  const fill = "fills" in n && n.fills[0]?.t !== "image" ? n.fills[0] : undefined;

  return (
    <>
      {"fills" in n && (
        <Row title="Fill">
          <FillControl
            value={fill}
            typeLabel="Fill type"
            colourLabel="Fill colour"
            onChange={(label, p) => set(label, { fills: [p] })}
          />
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
