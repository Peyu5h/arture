import { cn } from "@arture/ui";
import { type ClipOf, type Ramp, speedAt } from "@arture/video";
import { RAMPS } from "@arture/video/library";
import { type PointerEvent, useRef, useState } from "react";
import { Fold } from "../controls";
import type { Session } from "../session";
import { setRamp, setSpeed, speedsOf, spoken } from "../speed";

const [W, H, SLOW, FAST] = [216, 96, 0.1, 10];
// twice as fast is as far up as half as fast is down
const up = (speed: number) => Math.log(speed / SLOW) / Math.log(FAST / SLOW);
const down = (part: number) => SLOW * (FAST / SLOW) ** Math.min(1, Math.max(0, part));
const line = (r: Ramp, w: number, h: number) =>
  Array.from({ length: 49 }, (_, i) => i / 48)
    .concat(r.map((p) => p.at))
    .sort((a, b) => a - b)
    .map((at) => `${(at * w).toFixed(1)},${((1 - up(speedAt(r, at))) * h).toFixed(1)}`)
    .join(" ");
const NEAR = 0.02;

export function SpeedCurve({ session, clip }: { session: Session; clip: ClipOf<"video"> }) {
  const [draft, setDraft] = useState<Ramp | null>(null);
  const shown = draft ?? speedsOf(clip);
  const keep = (points: Ramp) => {
    setDraft(null);
    setRamp(session, clip, points);
  };
  const tile =
    "h-10 rounded-sm border border-border-strong text-2xs text-fg-muted hover:border-border-control hover:text-fg";
  return (
    <Fold title="Speed curve" set={!!clip.ramp}>
      <div className="grid grid-cols-4 gap-1">
        <button
          type="button"
          aria-pressed={!clip.ramp}
          onClick={() =>
            clip.ramp && setSpeed(session, clip, Math.min(4, Math.max(0.25, clip.speed)))
          }
          className={cn(tile, !clip.ramp && "border-fg text-fg")}
        >
          Even
        </button>
        {RAMPS.map((r) => (
          <button key={r.name} type="button" onClick={() => keep(r.points)} className={tile}>
            <svg viewBox="-2 -2 44 20" aria-hidden className="mx-auto h-4">
              <polyline points={line(r.points, 40, 16)} fill="none" stroke="currentColor" />
            </svg>
            {r.name}
          </button>
        ))}
      </div>
      {shown && <Curve points={shown} onDraft={setDraft} onKeep={keep} />}
    </Fold>
  );
}

function Curve({
  points,
  onDraft,
  onKeep,
}: {
  points: Ramp;
  onDraft: (r: Ramp | null) => void;
  onKeep: (r: Ramp) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const held = useRef<number | null>(null);
  // the ends stay at the ends, and no point goes past the next one
  const moved = (i: number, at: number, speed: number): Ramp => {
    const [before, after] = [points[i - 1], points[i + 1]];
    const kept = !before
      ? 0
      : !after
        ? 1
        : Math.min(after.at - NEAR, Math.max(before.at + NEAR, at));
    const near = Math.min(FAST, Math.max(SLOW, speed));
    return points.map((p, n) => (n === i ? { at: kept, speed: near } : p));
  };
  const under = (e: { clientX: number; clientY: number }) => {
    const r = box.current!.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, down(1 - (e.clientY - r.top) / r.height)] as const;
  };
  const drag = (e: PointerEvent, i: number) => {
    if (held.current === i) onDraft(moved(i, ...under(e)));
  };
  const add = (at: number) => {
    if (points.length > 11 || points.some((p) => Math.abs(p.at - at) < NEAR)) return;
    onKeep([...points, { at, speed: speedAt(points, at) }].sort((a, b) => a.at - b.at));
  };
  return (
    <>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the button below adds a point as well */}
      <div
        ref={box}
        onDoubleClick={(e) => add(under(e)[0])}
        className="relative mx-2 my-2 border border-border-strong"
        style={{ height: H }}
      >
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden className="size-full">
          <path d={`M0 ${H / 2}H${W}`} className="stroke-border-strong" strokeDasharray="3 3" />
          <polyline
            points={line(points, W, H)}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {points.map((p, i) => {
          const end = !i || i === points.length - 1;
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: a point is its place in the line
              key={i}
              type="button"
              role="slider"
              aria-label={`Speed at ${Math.round(p.at * 100)}%`}
              aria-orientation="vertical"
              aria-valuemin={SLOW}
              aria-valuemax={FAST}
              aria-valuenow={Math.round(p.speed * 100) / 100}
              aria-valuetext={spoken(p.speed)}
              title={spoken(p.speed)}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                held.current = i;
              }}
              onPointerMove={(e) => drag(e, i)}
              onPointerUp={(e) => {
                if (held.current === i && points[i]) onKeep(moved(i, ...under(e)));
                held.current = null;
              }}
              onPointerCancel={() => {
                held.current = null;
                onDraft(null);
              }}
              onDoubleClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => {
                const by = { ArrowUp: 1.1, ArrowDown: 1 / 1.1 }[e.key];
                const along = { ArrowLeft: -NEAR, ArrowRight: NEAR }[e.key];
                const gone = (e.key === "Delete" || e.key === "Backspace") && !end;
                if (!by && !along && !gone) return;
                e.preventDefault();
                e.stopPropagation();
                if (gone) onKeep(points.filter((_, n) => n !== i));
                else onKeep(moved(i, p.at + (along ?? 0), p.speed * (by ?? 1)));
              }}
              className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none rounded-full border border-fg bg-surface before:absolute before:-inset-2 focus-visible:outline-2 focus-visible:outline-ring"
              style={{ left: `${p.at * 100}%`, top: `${(1 - up(p.speed)) * 100}%` }}
            />
          );
        })}
      </div>
      <div className="flex items-center justify-between px-2 text-fg-muted text-xs">
        <span>0.1× to 10×, middle is 1×</span>
        <button
          type="button"
          className="hover:text-fg"
          onClick={() => {
            // in the middle of the longest stretch
            const gaps = points
              .slice(1)
              .map((p, i) => [p.at - points[i]!.at, (p.at + points[i]!.at) / 2]);
            add(gaps.sort((a, b) => b[0]! - a[0]!)[0]![1]!);
          }}
        >
          Add a point
        </button>
      </div>
    </>
  );
}
