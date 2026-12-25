import { Button, cn, SegmentedControl } from "@arture/ui";
import { type Crop, type Footage, type Keys, recropped, settled, shownSize } from "@arture/video";
import { type PointerEvent, useLayoutEffect, useRef, useState } from "react";
import { headIn } from "../playhead";
import type { Session } from "../session";
import { drag } from "../timeline/drag";
import { moved, type Part, pulled, shaped } from "./crop-box";
import { cursorOf, type Spot, turned } from "./geometry";

const SHAPES = [
  { value: "free", label: "Free" },
  { value: "16:9", label: "16:9" },
  { value: "9:16", label: "9:16" },
  { value: "1:1", label: "1:1" },
  { value: "4:5", label: "4:5" },
];
const PULLS = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;
const ALL: Part = { x: 0, y: 0, w: 1, h: 1 };

const seen = ({ crop: c, flipX, flipY }: Footage): Part =>
  c
    ? {
        x: flipX ? c.right : c.left,
        y: flipY ? c.bottom : c.top,
        w: 1 - c.left - c.right,
        h: 1 - c.top - c.bottom,
      }
    : ALL;
function cropOf(p: Part, { flipX, flipY }: Footage): Crop | undefined {
  const near = (n: number) => Math.max(0, Math.round(n * 1e4) / 1e4);
  const [a, b] = [near(p.x), near(1 - p.x - p.w)];
  const [c, d] = [near(p.y), near(1 - p.y - p.h)];
  if (a + b + c + d < 0.002) return undefined;
  const [left, right] = flipX ? [b, a] : [a, b];
  const [top, bottom] = flipY ? [d, c] : [c, d];
  return { left, right, top, bottom };
}

// written as one edit; what moves over time goes on moving the same way
function write(session: Session, id: string, part: Part) {
  const { store } = session.tl;
  const clip = store.clip(id) as Footage | undefined;
  const asset = clip && store.asset(clip.asset);
  if (!asset) return;
  const crop = cropOf(part, clip);
  if (JSON.stringify(crop) === JSON.stringify(clip.crop)) return;
  const now = settled(clip, headIn(session, clip));
  const { x, y, scale, ...rest } = recropped(now, crop, asset, store.project);
  const keys = clip.keys as Keys | undefined;
  const props: Record<string, unknown> = { ...rest };
  const next: Keys = { ...keys };
  for (const [p, to] of Object.entries({ x, y, scale }) as ["x" | "y" | "scale", number][]) {
    const by = (v: number) => (p === "scale" ? (v * to) / now.scale : v + to - now[p]);
    if (keys?.[p]) next[p] = keys[p].map((k) => ({ ...k, value: by(k.value) }));
    else props[p] = to;
  }
  if (keys) props.keys = next;
  session.apply("Crop", [{ op: "update", id, props }]);
}

// the whole picture with what will be cut off darkened, and a box around what stays
export function Cropping({
  session,
  clip,
  spot,
  floor,
  onDone,
}: {
  session: Session;
  clip: Footage;
  spot: Spot;
  // the lowest place there is room for its buttons
  floor: number;
  onDone: () => void;
}) {
  const [part, setPart] = useState(() => seen(clip));
  const [shape, setShape] = useState("free");
  const box = useRef<HTMLDivElement>(null);
  const last = useRef<Part | null>(null);
  const { id } = clip;
  const set = (p: Part) => {
    last.current = p;
    setPart(p);
  };
  // whichever way it ends, what was set is kept; only escape forgets it first
  useLayoutEffect(() => {
    box.current?.focus({ preventScroll: true });
    return () => {
      if (last.current) write(session, id, last.current);
      last.current = null;
    };
  }, [session, id]);

  const asset = session.tl.store.asset(clip.asset);
  const whole = shownSize(asset ?? { w: 0, h: 0 }, session.tl.store.project);
  const ratioOf = (s: string) => {
    if (s === "free") return undefined;
    const [w, h] = s.split(":").map(Number) as [number, number];
    // it is turned with the picture, and the shape is the one people see
    const side = Math.round(clip.rotation / 90) % 2 !== 0;
    return ((side ? h / w : w / h) * whole.h) / whole.w;
  };
  const ratio = ratioOf(shape);
  const press = (e: PointerEvent, step: (dx: number, dy: number) => Part) => {
    if (e.button) return;
    e.stopPropagation();
    drag(e, {
      move(ev) {
        const d = turned(ev.clientX - e.clientX, ev.clientY - e.clientY, -spot.turn);
        set(step(d.x / spot.w, d.y / spot.h));
      },
      end: (ok) => {
        if (!ok) set(part);
      },
    });
  };
  const at = (n: number) => `${n * 100}%`;
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset is for forms
    <div
      ref={box}
      role="group"
      aria-label="Crop"
      tabIndex={-1}
      className="pointer-events-auto absolute inset-0 outline-none"
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key !== "Enter" && e.key !== "Escape") return;
        if (e.key === "Escape") last.current = null;
        e.preventDefault();
        e.stopPropagation();
        onDone();
      }}
    >
      <div
        className="absolute"
        style={{
          left: spot.x - spot.w / 2,
          top: spot.y - spot.h / 2,
          width: spot.w,
          height: spot.h,
          rotate: `${spot.turn}deg`,
        }}
      >
        <div className="absolute inset-0 overflow-hidden">
          <div
            data-crop
            className="absolute cursor-move touch-none outline-[9999px] outline-black/60"
            style={{ left: at(part.x), top: at(part.y), width: at(part.w), height: at(part.h) }}
            onPointerDown={(e) => press(e, (dx, dy) => moved(part, dx, dy))}
          />
        </div>
        <div
          className="pointer-events-none absolute border border-white"
          style={{ left: at(part.x), top: at(part.y), width: at(part.w), height: at(part.h) }}
        >
          <span className="absolute inset-x-0 top-1/3 h-1/3 border-white/40 border-y" />
          <span className="absolute inset-y-0 left-1/3 w-1/3 border-white/40 border-x" />
          {PULLS.map(([u, v]) => (
            <span
              key={`${u}${v}`}
              data-crop-handle={`${u}${v}`}
              className="pointer-events-auto absolute -mt-4 -ml-4 grid size-8 touch-none place-items-center"
              style={{
                left: at((u + 1) / 2),
                top: at((v + 1) / 2),
                cursor: cursorOf(u, v, spot.turn),
              }}
              onPointerDown={(e) => press(e, (dx, dy) => pulled(part, u, v, dx, dy, ratio))}
            >
              <span
                className={cn(
                  "border border-black/30 bg-white",
                  u && v ? "size-2.5" : u ? "h-5 w-1.5" : "h-1.5 w-5",
                )}
              />
            </span>
          ))}
        </div>
      </div>
      <div
        role="toolbar"
        aria-label="Crop shape"
        style={{ top: floor - 44 }}
        className="absolute left-1/2 z-20 flex w-max -translate-x-1/2 items-center gap-1 rounded-md border border-border bg-surface-raised p-1 text-fg"
      >
        <SegmentedControl
          label="Shape"
          items={SHAPES}
          value={shape}
          onChange={(s) => {
            setShape(s);
            const r = ratioOf(s);
            if (r) set(shaped(part, r));
          }}
        />
        <Button
          variant="ghost"
          disabled={part.w === 1 && part.h === 1}
          onKeyDown={(e) => e.key === "Enter" && e.stopPropagation()}
          onClick={() => {
            setShape("free");
            set(ALL);
          }}
        >
          Reset
        </Button>
        <Button variant="primary" onClick={onDone}>
          Done
        </Button>
      </div>
    </div>
  );
}
