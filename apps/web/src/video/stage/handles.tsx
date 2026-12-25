import { cn } from "@arture/ui";
import type { VisualClip } from "@arture/video";
import { RotateCw } from "lucide-react";
import type { PointerEvent, ReactNode } from "react";
import { cursorOf, placeOn, type Spot } from "./geometry";
import { type Board, scaleBy, turn } from "./press";
import { widen } from "./words";

const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;
const SIDES = [
  [-1, 0],
  [1, 0],
] as const;
// what a finger can hit, around what is drawn
const HIT =
  "pointer-events-auto absolute z-10 -ml-3 -mt-3 grid size-6 touch-none place-items-center";
const OUT = 24;

export interface Area {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

// corners make it larger, sides of a text say where lines wrap, and the round one turns it
export function Handles({
  clip,
  spot,
  area,
  board,
}: {
  clip: VisualClip;
  spot: Spot;
  // what is on screen around the frame; a handle outside waits at its edge
  area: Area;
  board: () => Board;
}) {
  const at = (u: number, v: number, out = 0) => {
    const p = placeOn(spot, u, v, out);
    return {
      left: Math.min(area.right - 8, Math.max(area.left + 8, p.x)),
      top: Math.min(area.bottom - 8, Math.max(area.top + 8, p.y)),
    };
  };
  const grip = (
    key: string,
    style: { left: number; top: number },
    cursor: string,
    press: (e: PointerEvent) => void,
    children: ReactNode,
  ) => (
    <span
      key={key}
      data-handle={key}
      className={HIT}
      style={{ ...style, cursor }}
      onPointerDown={(e) => {
        if (e.button) return;
        e.stopPropagation();
        press(e);
      }}
    >
      {children}
    </span>
  );
  const narrow = spot.h < 28;
  return (
    <>
      {clip.type === "text" &&
        SIDES.map(([u, v]) =>
          grip(
            u < 0 ? "left" : "right",
            at(u, v),
            cursorOf(u, v, spot.turn),
            (e) => widen(e, board(), clip, spot, u),
            <span
              className={cn(
                "w-[7px] rounded-full border border-selection bg-canvas-page",
                narrow ? "h-2.5" : "h-5",
              )}
              style={{ rotate: `${spot.turn}deg` }}
            />,
          ),
        )}
      {CORNERS.map(([u, v]) =>
        grip(
          `${u}${v}`,
          at(u, v),
          cursorOf(u, v, spot.turn),
          (e) => scaleBy(e, board(), clip, spot),
          <span
            className="size-2.5 border border-selection bg-canvas-page"
            style={{ rotate: `${spot.turn}deg` }}
          />,
        ),
      )}
      {grip(
        "turn",
        at(0, 1, OUT),
        "grab",
        (e) => turn(e, board(), clip, spot),
        <span className="grid size-5 place-items-center rounded-full border border-border-control bg-surface-raised text-fg">
          <RotateCw size={11} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
        </span>,
      )}
    </>
  );
}
