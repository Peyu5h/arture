"use client";

import type { Effect, Node } from "@arture/schema";
import { SegmentedControl } from "@arture/ui";
import { Slider } from "./slider";
import type { Viewport } from "./viewport";

// a change to one layer, and the same shown on the canvas before it is one
export type Edit = {
  set: (label: string, props: Record<string, unknown>) => void;
  show: (props: Record<string, unknown>) => void;
};

// where a change is shown and written, which need not be the canvas of a design
export type Board = Pick<Viewport, "setPreview"> & {
  apply: (label: string, ops: unknown[]) => unknown;
};
export const editing = (vp: Board, id: string): Edit => ({
  show: (props) => vp.setPreview(id, props as Partial<Node>),
  set(label, props) {
    vp.setPreview(id, null);
    vp.apply(label, [{ op: "update", id, props }]);
  },
});

const SHADOWS: { label: string; e: Effect }[] = [
  { label: "Soft", e: { t: "shadow", x: 0, y: 12, blur: 32, color: "#0000002e" } },
  { label: "Hard", e: { t: "shadow", x: 10, y: 10, blur: 0, color: "#1f1d1aff" } },
  { label: "Lift", e: { t: "shadow", x: 0, y: 4, blur: 10, color: "#0000004d" } },
];
const withEffect = (n: Node, t: Effect["t"], e: Effect | null) => ({
  effects: [...(n.effects ?? []).filter((x) => x.t !== t), ...(e ? [e] : [])],
});

export function Corners({ n, edit }: { n: Node; edit: Edit }) {
  if (!("radius" in n)) return null;
  return (
    <Slider
      label="Corners"
      min={0}
      max={Math.floor(Math.min(n.w, n.h) / 2)}
      value={typeof n.radius === "number" ? n.radius : n.radius[0]}
      onMove={(radius) => edit.show({ radius })}
      onChange={(radius) => edit.set("Corners", { radius })}
    />
  );
}

export function Shadow({ n, edit }: { n: Node; edit: Edit }) {
  const shadow = n.effects?.find((e) => e.t === "shadow");
  return (
    <div className="flex items-center gap-2">
      <span className="w-24 shrink-0 text-fg-muted text-xs">Shadow</span>
      <SegmentedControl
        label="Shadow"
        className="min-w-0 flex-1 [&>*]:flex-1 [&>*]:px-0"
        items={["None", ...SHADOWS.map((x) => x.label)].map((x) => ({ value: x, label: x }))}
        // a shadow set elsewhere matches no preset and leaves every option off
        value={
          shadow
            ? SHADOWS.find((x) => JSON.stringify(x.e) === JSON.stringify(shadow))?.label
            : "None"
        }
        onChange={(v) =>
          edit.set("Shadow", withEffect(n, "shadow", SHADOWS.find((x) => x.label === v)?.e ?? null))
        }
      />
    </div>
  );
}

export function Look({ n, edit }: { n: Node; edit: Edit }) {
  return (
    <>
      <Corners n={n} edit={edit} />
      <Slider
        label="Opacity"
        min={0}
        max={100}
        value={Math.round(n.opacity * 100)}
        onMove={(v) => edit.show({ opacity: v / 100 })}
        onChange={(v) => edit.set("Opacity", { opacity: v / 100 })}
      />
      <Shadow n={n} edit={edit} />
    </>
  );
}

export function Blur({ n, edit }: { n: Node; edit: Edit }) {
  const blur = n.effects?.find((e) => e.t === "blur");
  const to = (r: number) => withEffect(n, "blur", r ? { t: "blur", r } : null);
  return (
    <Slider
      label="Blur"
      min={0}
      max={40}
      value={blur?.t === "blur" ? blur.r : 0}
      onMove={(r) => edit.show(to(r))}
      onChange={(r) => edit.set("Blur", to(r))}
    />
  );
}
