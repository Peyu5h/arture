import { Button } from "@arture/ui";
import type { Footage, Mask } from "@arture/video";
import { RotateCw } from "lucide-react";
import { type PointerEvent, useLayoutEffect, useRef } from "react";
import type { Session } from "../session";
import { drag } from "../timeline/drag";
import { cursorOf, RAD, type Spot, turned } from "./geometry";

const PULLS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
] as const;
const ARROWS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};
const near = (n: number) => Math.round(n * 1000) / 1000;
const within = (n: number, a: number, b: number) => near(Math.max(a, Math.min(b, n)));

// a mask as a box on the picture: moved, pulled from its middle and turned
export function Masking({
  session,
  clip,
  mask,
  spot,
  floor,
  onDone,
}: {
  session: Session;
  clip: Footage;
  // as it is drawn now, also while it is dragged
  mask: Mask;
  spot: Spot;
  floor: number;
  onDone: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const middle = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => box.current?.focus({ preventScroll: true }), []);

  const live = (next: Partial<Mask>) =>
    session.show({ clips: new Map([[clip.id, { mask: { ...mask, ...next } }]]) });
  const set = (next: Partial<Mask> | null) => {
    session.show(null);
    if (!next) return;
    session.apply("Mask", [{ op: "update", id: clip.id, props: { mask: { ...mask, ...next } } }]);
  };
  const press = (
    e: PointerEvent,
    step: (ev: { clientX: number; clientY: number }) => Partial<Mask>,
  ) => {
    if (e.button) return;
    e.stopPropagation();
    let next: Partial<Mask> | null = null;
    drag(e, {
      move: (ev) => {
        next = step(ev);
        live(next);
      },
      end: (ok) => set(ok ? next : null),
    });
  };
  const move = (e: PointerEvent) =>
    press(e, (ev) => {
      const d = turned(ev.clientX - e.clientX, ev.clientY - e.clientY, -spot.turn);
      return {
        x: within(mask.x + d.x / spot.w, -1, 1),
        y: within(mask.y + d.y / spot.h, -1, 1),
      };
    });
  const pull = (e: PointerEvent, u: number, v: number) =>
    press(e, (ev) => {
      const by = turned(ev.clientX - e.clientX, ev.clientY - e.clientY, -spot.turn - mask.turn);
      const w = mask.w + (u * by.x * 2) / spot.w;
      const h = mask.h + (v * by.y * 2) / spot.h;
      if (!u) return { h: within(h, 0.02, 3) };
      if (!v) return { w: within(w, 0.02, 3) };
      // a corner keeps the shape as it is
      const k = Math.max(0.05, (w / mask.w + h / mask.h) / 2);
      return { w: within(mask.w * k, 0.02, 3), h: within(mask.h * k, 0.02, 3) };
    });
  const turn = (e: PointerEvent) =>
    press(e, (ev) => {
      const b = middle.current!.getBoundingClientRect();
      const [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
      const angle = Math.atan2(ev.clientY - y, ev.clientX - x) / RAD + 90 - spot.turn;
      const to = Math.round(((((angle + 180) % 360) + 360) % 360) - 180);
      // it stops at the quarter turns
      const quarter = Math.round(to / 45) * 45;
      return { turn: Math.abs(to - quarter) < 4 ? quarter : to };
    });

  const endless = mask.shape === "line" || mask.shape === "band";
  const [w, h] = [
    endless ? spot.w * 3 : mask.w * spot.w,
    mask.shape === "line" ? 0 : mask.h * spot.h,
  ];
  const pulls = PULLS.filter(([u, v]) =>
    mask.shape === "line" ? false : endless ? !u && v : mask.shape === "box" || (u && v),
  );
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset is for forms
    <div
      ref={box}
      role="group"
      aria-label="Mask"
      tabIndex={-1}
      className="pointer-events-auto absolute inset-0 outline-none"
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        const by = ARROWS[e.key];
        if (!by && e.key !== "Enter" && e.key !== "Escape") return;
        e.preventDefault();
        e.stopPropagation();
        if (!by) return onDone();
        const far = e.shiftKey ? 0.1 : 0.01;
        set({
          x: within(mask.x + by[0] * far, -1, 1),
          y: within(mask.y + by[1] * far, -1, 1),
        });
      }}
    >
      <div
        className="absolute cursor-move touch-none"
        style={{
          left: spot.x - spot.w / 2,
          top: spot.y - spot.h / 2,
          width: spot.w,
          height: spot.h,
          rotate: `${spot.turn}deg`,
        }}
        onPointerDown={move}
      >
        <div
          ref={middle}
          className="absolute size-0"
          style={{
            left: `${50 + mask.x * 100}%`,
            top: `${50 + mask.y * 100}%`,
            rotate: `${mask.turn}deg`,
          }}
        >
          <span
            className="pointer-events-none absolute border border-white outline-1 outline-black/40 border-dashed"
            style={{ left: -w / 2, top: -h / 2, width: w, height: h }}
          />
          {pulls.map(([u, v]) => (
            <span
              key={`${u}${v}`}
              data-mask-handle={`${u}${v}`}
              className="absolute -mt-4 -ml-4 grid size-8 touch-none place-items-center"
              style={{
                left: (u * w) / 2,
                top: (v * h) / 2,
                cursor: cursorOf(u, v, spot.turn + mask.turn),
              }}
              onPointerDown={(e) => pull(e, u, v)}
            >
              <span className="size-2.5 rounded-full border border-black/30 bg-white" />
            </span>
          ))}
          {mask.shape !== "ellipse" && (
            <span
              data-mask-handle="turn"
              className="absolute -mt-4 -ml-4 grid size-8 cursor-grab touch-none place-items-center"
              style={{ left: 0, top: -h / 2 - 26 }}
              onPointerDown={turn}
            >
              <span className="grid size-5 place-items-center rounded-full border border-black/30 bg-white text-black">
                <RotateCw size={11} strokeWidth={2} aria-hidden />
              </span>
            </span>
          )}
        </div>
      </div>
      <Button
        variant="primary"
        onClick={onDone}
        style={{ top: floor - 44 }}
        className="absolute left-1/2 z-20 -translate-x-1/2"
      >
        Done
      </Button>
    </div>
  );
}
