import { type ChartSpec, changeChart, chartData, type Drawn, placed } from "@arture/sheet";
import { cn } from "@arture/ui";
import { useTheme } from "next-themes";
import { type PointerEvent, useMemo, useRef, useState } from "react";
import type { Session } from "../session";
import { useSteps } from "../use-session";
import { widthOf } from "../view/text";
import { lookOf, type Picture, picture } from "./draw";
import { Shape } from "./shapes";

type Spec = ChartSpec & { id: string };
type Box = { x: number; y: number; w: number; h: number };
const LEAST = { w: 200, h: 140 };

// where it stands on the sheet, before zoom
export function placeOf(s: Session, c: ChartSpec) {
  const { rows, cols, rowTrack, colTrack } = s.sheet;
  // the cell it hung on may be gone
  const r = rows.pos(c.row)?.i ?? 0;
  const k = cols.pos(c.col)?.i ?? 0;
  return { x: colTrack.start(k) + c.dx, y: rowTrack.start(r) + c.dy };
}
export function pictureOf(data: Drawn | null, spec: ChartSpec, dark: boolean, font?: string) {
  const family = getComputedStyle(document.body).fontFamily;
  const look = lookOf(spec, dark, font ?? family);
  return picture(data, spec, look, (t, px, weight) => widthOf(t, `${weight} ${px}px ${family}`));
}

export function Charts({ s }: { s: Session }) {
  useSteps(s);
  return s.sheet.charts.map((c) => <One key={c.id} s={s} spec={c} />);
}

function One({ s, spec }: { s: Session; spec: Spec }) {
  useSteps(s);
  const dark = useTheme().resolvedTheme === "dark";
  const [drag, setDrag] = useState<Box | null>(null);
  const el = useRef<HTMLElement>(null);
  const at = placeOf(s, spec);
  const box = drag ?? { ...at, w: spec.w, h: spec.h };
  const { w, h } = box;
  // read anew when a cell changes, drawn anew when it is pulled larger
  // biome-ignore lint/correctness/useExhaustiveDependencies: the cells may have changed
  const data = useMemo(() => chartData(s.sheet, spec), [s, spec, s.edits]);
  const pic = useMemo(() => pictureOf(data, { ...spec, w, h }, dark), [data, spec, w, h, dark]);
  const on = s.chart === spec.id;
  const z = s.zoom;

  const choose = () => {
    s.editing.finish();
    s.chart = spec.id;
    s.changed();
  };
  const keep = (b: Box) =>
    changeChart(s.book, s.sheet, spec.id, { ...placed(s.sheet, b.x, b.y), w: b.w, h: b.h });
  // corner: -1 for the left or the top, 1 for the right or the bottom, 0 moves all of it
  const pull = (e: PointerEvent, cx: -1 | 0 | 1, cy: -1 | 0 | 1) => {
    if (e.button) return;
    e.preventDefault();
    e.stopPropagation();
    choose();
    el.current?.focus({ preventScroll: true });
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    const from = { x: e.clientX, y: e.clientY };
    const old = { ...at, w: spec.w, h: spec.h };
    let now = old;
    const move = (m: globalThis.PointerEvent) => {
      const [dx, dy] = [(m.clientX - from.x) / z, (m.clientY - from.y) / z];
      if (now === old && Math.hypot(dx, dy) < 3) return;
      const nw = Math.max(LEAST.w, old.w + cx * dx);
      const nh = Math.max(LEAST.h, old.h + cy * dy);
      now =
        cx || cy
          ? {
              w: Math.round(nw),
              h: Math.round(nh),
              x: cx < 0 ? old.x + old.w - nw : old.x,
              y: cy < 0 ? old.y + old.h - nh : old.y,
            }
          : { ...old, x: Math.max(0, old.x + dx), y: Math.max(0, old.y + dy) };
      setDrag(now);
    };
    const up = (u: Event) => {
      target.removeEventListener("pointermove", move as EventListener);
      target.removeEventListener("pointerup", up);
      target.removeEventListener("pointercancel", up);
      setDrag(null);
      if (now !== old && u.type === "pointerup") keep(now);
    };
    target.addEventListener("pointermove", move as EventListener);
    target.addEventListener("pointerup", up);
    target.addEventListener("pointercancel", up);
  };

  return (
    <figure
      ref={el}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: it can be chosen
      tabIndex={0}
      aria-label={`Chart ${spec.title}`.trim()}
      data-chart={spec.id}
      onFocus={() => !on && choose()}
      onPointerDown={(e) => pull(e, 0, 0)}
      onContextMenu={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        const by = { ArrowUp: [0, -8], ArrowDown: [0, 8], ArrowLeft: [-8, 0], ArrowRight: [8, 0] }[
          e.key
        ];
        if (by) keep({ x: at.x + by[0]!, y: at.y + by[1]!, w: spec.w, h: spec.h });
        else if (e.key === "Delete" || e.key === "Backspace") s.dropChart();
        else if (e.key === "Escape") {
          s.chart = null;
          s.changed();
        } else return;
        e.preventDefault();
        if (!by) s.focus();
      }}
      className={cn(
        "pointer-events-auto absolute top-0 left-0 touch-none rounded-md border border-border-strong bg-surface outline-none",
        on && "border-selection ring-1 ring-selection",
      )}
      style={{
        width: w * z,
        height: h * z,
        transform: `translate(${box.x * z}px, ${box.y * z}px)`,
      }}
    >
      {pic ? <Drawing pic={pic} title={spec.title} still={!!drag} /> : <Nothing />}
      {on &&
        ([-1, 1] as const).flatMap((cy) =>
          ([-1, 1] as const).map((cx) => (
            <span
              key={`${cx}${cy}`}
              onPointerDown={(e) => pull(e, cx, cy)}
              className={cn(
                "absolute size-2.5 rounded-[2px] border border-selection bg-surface",
                cx < 0 ? "-left-1.5" : "-right-1.5",
                cy < 0 ? "-top-1.5" : "-bottom-1.5",
                cx === cy ? "cursor-nwse-resize" : "cursor-nesw-resize",
              )}
            />
          )),
        )}
    </figure>
  );
}

function Drawing({ pic, title, still }: { pic: Picture; title: string; still: boolean }) {
  const [over, setOver] = useState<{ i: number; x: number; y: number } | null>(null);
  const mark = over && !still ? pic.marks[over.i] : undefined;
  // the one under the pointer, or the nearest that is close by
  const find = (e: PointerEvent<SVGSVGElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const [x, y] = [((e.clientX - b.x) / b.width) * pic.w, ((e.clientY - b.y) / b.height) * pic.h];
    let best = { i: -1, d: 70 };
    pic.marks.forEach(({ box }, i) => {
      const dx = Math.max(box.x - x, 0, x - box.x - box.w);
      const dy = Math.max(box.y - y, 0, y - box.y - box.h);
      const d = Math.hypot(dx, dy);
      if (d < best.d) best = { i, d };
    });
    const px = [e.clientX - b.x, e.clientY - b.y] as const;
    setOver(best.i < 0 ? null : { i: best.i, x: px[0], y: px[1] });
  };
  const ring = mark && mark.box.w < pic.w * 0.4 ? mark.box : null;
  return (
    <>
      <svg
        viewBox={`0 0 ${pic.w} ${pic.h}`}
        role="img"
        aria-label={`${title ? `${title}. ` : ""}${pic.marks
          .slice(0, 40)
          .map((m) => `${m.label}: ${m.value}`)
          .join(", ")}`}
        onPointerMove={find}
        onPointerLeave={() => setOver(null)}
        className="size-full select-none"
      >
        {pic.layers.map((l, i) => (
          <Shape key={`${i.toString()}${l.name}`} layer={l} />
        ))}
        {ring && (
          <rect
            x={ring.x - 3}
            y={ring.y - 3}
            width={ring.w + 6}
            height={ring.h + 6}
            rx={5}
            fill="none"
            stroke="currentColor"
            strokeWidth={2.4}
            opacity={0.6}
          />
        )}
      </svg>
      {mark && (
        <div
          className="pointer-events-none absolute z-(--z-float) max-w-52 whitespace-nowrap rounded-sm bg-surface-raised px-2 py-1 text-xs shadow-md"
          style={{ left: over!.x + 12, top: over!.y + 12 }}
        >
          <span className="text-fg-muted">{mark.label}</span>{" "}
          <span className="font-medium tabular-nums">{mark.value}</span>
        </div>
      )}
    </>
  );
}

const Nothing = () => (
  <p className="grid size-full place-items-center p-6 text-center text-fg-muted text-sm">
    There are no numbers in the cells of this chart yet.
  </p>
);
