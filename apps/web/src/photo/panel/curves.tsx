import { type Channel, lineThrough, type Point } from "@arture/photo";
import { SegmentedControl } from "@arture/ui";
import { type PointerEvent, useState } from "react";
import type { Session } from "../session";
import type { Edit } from "./edit";
import { shapeOf, useCounts } from "./histogram";

const FLAT: Point[] = [
  [0, 0],
  [1, 1],
];
const LINES: { value: Channel; label: string; color: string }[] = [
  { value: "rgb", label: "All", color: "var(--fg)" },
  { value: "r", label: "Red", color: "#e0564f" },
  { value: "g", label: "Green", color: "#55a868" },
  { value: "b", label: "Blue", color: "#4c7fd6" },
];
const NEAR = 0.05;
const between = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function CurveBox({ s, edit }: { s: Session; edit: Edit }) {
  const [on, setOn] = useState<Channel>("rgb");
  const [draft, setDraft] = useState<Point[] | null>(null);
  const [at, setAt] = useState<number | null>(null);
  const counts = useCounts(s);
  const points = draft ?? edit.d.curves?.[on] ?? FLAT;
  const patch = (p: Point[]) => ({ curves: { ...edit.d.curves, [on]: p } });
  const f = lineThrough(points);
  const line = Array.from({ length: 65 }, (_, i) => `${i ? "L" : "M"}${i / 64} ${1 - f(i / 64)}`);
  const write = (p: Point[]) => {
    setDraft(null);
    edit.set(patch(p));
  };

  // a press on the line makes a point; pulled out of the box it goes
  const press = (e: PointerEvent<SVGSVGElement>) => {
    if (e.button) return;
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const spot = (m: { clientX: number; clientY: number }) => {
      const b = el.getBoundingClientRect();
      return [(m.clientX - b.x) / b.width, 1 - (m.clientY - b.y) / b.height] as const;
    };
    const [x, y] = spot(e);
    let list = [...points];
    let i = list.findIndex((p) => Math.hypot(p[0] - x, p[1] - y) < NEAR * 1.4);
    if (i < 0) {
      if (list.length > 15) return;
      list = [...list, [between(x, 0, 1), between(y, 0, 1)] as Point].sort((a, b) => a[0] - b[0]);
      i = list.findIndex((p) => p[0] === between(x, 0, 1));
    }
    setAt(i);
    const others = list;
    const move = (m: globalThis.PointerEvent) => {
      const [mx, my] = spot(m);
      const ends = i === 0 || i === others.length - 1;
      const out = !ends && (mx < -0.12 || mx > 1.12 || my < -0.12 || my > 1.12);
      const low = i ? others[i - 1]![0] + 0.01 : 0;
      const high = i < others.length - 1 ? others[i + 1]![0] - 0.01 : 1;
      const moved: Point = [between(mx, low, high), between(my, 0, 1)];
      list = out ? others.filter((_, k) => k !== i) : others.map((p, k) => (k === i ? moved : p));
      setDraft(list);
      edit.try(patch(list));
    };
    move(e.nativeEvent);
    const up = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      write(list);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  };
  const key = (e: React.KeyboardEvent, i: number) => {
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[
      e.key
    ];
    const ends = i === 0 || i === points.length - 1;
    if (by) {
      const k = e.shiftKey ? 0.05 : 0.01;
      const p = points[i]!;
      const low = i ? points[i - 1]![0] + 0.01 : 0;
      const high = i < points.length - 1 ? points[i + 1]![0] - 0.01 : 1;
      const to: Point = [between(p[0] + by[0]! * k, low, high), between(p[1] + by[1]! * k, 0, 1)];
      write(points.map((q, j) => (j === i ? to : q)));
    } else if ((e.key === "Delete" || e.key === "Backspace") && !ends)
      write(points.filter((_, j) => j !== i));
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  const { color } = LINES.find((l) => l.value === on)!;
  return (
    <>
      <SegmentedControl
        label="Curve"
        className="w-full [&>*]:flex-1"
        items={LINES}
        value={on}
        onChange={(v) => {
          setOn(v);
          setAt(null);
        }}
      />
      {/* biome-ignore lint/a11y/useSemanticElements: a drawing with points on it */}
      <svg
        viewBox="0 0 1 1"
        onPointerDown={press}
        onDoubleClick={() => write(FLAT)}
        role="group"
        aria-label="Curve, press the line to add a point"
        className="mt-1 block aspect-square w-full touch-none overflow-visible rounded-xs bg-canvas"
      >
        {counts && (
          <path
            d={shapeOf(on === "rgb" ? counts.y : counts[on])}
            transform={`scale(${1 / 255} 0.01)`}
            fill="var(--fg)"
            opacity={0.08}
          />
        )}
        {[0.25, 0.5, 0.75].map((v) => (
          <path
            key={v}
            d={`M${v} 0V1M0 ${v}H1`}
            stroke="var(--border-strong)"
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
        ))}
        <path
          d={line.join("")}
          fill="none"
          stroke={color}
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
        />
        {points.map((p, i) => (
          <circle
            // biome-ignore lint/suspicious/noArrayIndexKey: a point is known by its place in the row
            key={i}
            role="slider"
            tabIndex={0}
            aria-label={`Point ${i + 1}`}
            aria-valuemin={0}
            aria-valuemax={255}
            aria-valuenow={Math.round(p[1] * 255)}
            aria-valuetext={`${Math.round(p[0] * 255)} becomes ${Math.round(p[1] * 255)}`}
            cx={p[0]}
            cy={1 - p[1]}
            r={0.018}
            onKeyDown={(e) => key(e, i)}
            fill={at === i ? color : "var(--surface)"}
            stroke={color}
            strokeWidth={1.5}
            vectorEffect="non-scaling-stroke"
            className="cursor-move outline-none focus-visible:[stroke-width:3]"
          />
        ))}
      </svg>
    </>
  );
}
