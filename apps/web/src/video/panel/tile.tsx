import { cn } from "@arture/ui";
import { type ReactNode, useEffect, useRef } from "react";
import { type Carried, draggable } from "./carry";

// two canvas pixels for one on the page
export const TILE = { w: 264, h: 166 };
// draws a moment of it, from 0 to 1
export type Paint = (ctx: CanvasRenderingContext2D, at: number) => void;

// one tile moves at a time, and nothing runs once it is left
let stop = () => {};
function run(draw: (at: number) => void, seconds: number) {
  stop();
  const from = performance.now();
  let id = requestAnimationFrame(function step(now) {
    draw((Math.max(0, now - from) / 1000 / seconds) % 1);
    id = requestAnimationFrame(step);
  });
  stop = () => cancelAnimationFrame(id);
}
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Tile({
  name,
  about,
  paint,
  seconds,
  rest,
  size = TILE,
  load,
  thing,
  pressed,
  onAdd,
  children,
}: {
  name: string;
  about: string;
  paint: Paint;
  seconds: number;
  // the moment shown while it stands still
  rest: number;
  size?: { w: number; h: number };
  // what it cannot be drawn well without
  load?: () => Promise<unknown>;
  // what is dragged out; without it the tile is only pressed
  thing?: () => Carried;
  pressed?: boolean;
  onAdd: () => void;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const latest = useRef(paint);
  latest.current = paint;
  const draw = (at: number) => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.resetTransform();
    ctx.clearRect(0, 0, size.w, size.h);
    latest.current(ctx, at);
  };
  const still = useRef(() => {});
  still.current = () => draw(rest);
  // biome-ignore lint/correctness/useExhaustiveDependencies: drawn again when it would look different
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      io.disconnect();
      still.current();
      void load?.().then(() => still.current());
    });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, [paint]);

  const play = () => {
    if (!calm()) run(draw, seconds);
  };
  const leave = () => {
    stop();
    still.current();
  };
  return (
    <button
      type="button"
      data-tile
      title={about}
      aria-label={`Add ${name}`}
      aria-pressed={pressed}
      onClick={onAdd}
      onPointerEnter={play}
      onPointerLeave={leave}
      onFocus={play}
      onBlur={leave}
      {...(thing && draggable(thing))}
      className="group block w-full rounded-sm text-left outline-none"
    >
      <span
        className={cn(
          "relative block overflow-hidden rounded-sm bg-surface-active outline-1 outline-transparent outline-offset-1 transition-[outline-color] duration-(--duration-fast) group-hover:outline-border-strong group-focus-visible:outline-2 group-focus-visible:outline-ring group-active:outline-border-control",
          pressed && "outline-2 outline-selection",
        )}
      >
        <canvas ref={ref} width={size.w} height={size.h} aria-hidden className="block w-full" />
        {children}
      </span>
      <span className="mt-1 block truncate text-[11px] text-fg-muted group-hover:text-fg">
        {name}
      </span>
    </button>
  );
}
