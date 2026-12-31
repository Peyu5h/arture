import type { Point } from "@arture/pdf";
import { type PointerEvent, useRef } from "react";
import { smooth } from "../tool/shapes";

export const PAD = { w: 440, h: 170 };
const at = ({ x, y }: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;

// paper to write on, white in every theme
export function Pad({
  strokes,
  color,
  onChange,
}: {
  strokes: readonly (readonly Point[])[];
  color: string;
  onChange: (strokes: Point[][]) => void;
}) {
  const pen = useRef<number | null>(null);
  const point = (e: PointerEvent<SVGSVGElement>): Point => {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - r.x) / r.width) * PAD.w,
      y: ((e.clientY - r.y) / r.height) * PAD.h,
    };
  };
  const rest = strokes.map((s) => [...s]);
  return (
    <svg
      viewBox={`0 0 ${PAD.w} ${PAD.h}`}
      role="img"
      aria-label="Write your signature here"
      className="w-full cursor-crosshair touch-none rounded-md border border-border bg-white"
      onPointerDown={(e) => {
        if (e.button) return;
        pen.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        onChange([...rest, [point(e)]]);
      }}
      onPointerMove={(e) => {
        if (e.pointerId !== pen.current) return;
        const last = rest.at(-1) ?? [];
        onChange([...rest.slice(0, -1), [...last, point(e)]]);
      }}
      onPointerUp={() => {
        pen.current = null;
      }}
      onPointerCancel={() => {
        pen.current = null;
      }}
    >
      <path d={`M24 ${PAD.h - 40}H${PAD.w - 24}`} stroke="#d4d4d4" strokeWidth={1} />
      <path
        d={strokes.map((s) => smooth(s, at)).join("")}
        fill="none"
        stroke={color}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
