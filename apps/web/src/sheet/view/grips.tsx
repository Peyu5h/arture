import { rectOf } from "@arture/sheet";
import { cn } from "@arture/ui";
import type { PointerEvent, RefObject } from "react";
import type { Session } from "../session";
import { stretch } from "./drags";
import { follow } from "./follow";
import type { GridView } from "./grid";
import { HEAD, type Layout } from "./layout";

const WHOLE = { r: 500_000, c: 16_000 };
const wholeOf = ({ area: b }: Session) =>
  b.r1 - b.r0 > WHOLE.r ? "cols" : b.c1 - b.c0 > WHOLE.c ? "rows" : null;

// what a finger pulls, which on the cells themselves only scrolls: the corners of what is chosen,
// or the edge of a whole row or column to change its size
export function Grips({
  view,
  grips,
}: {
  view: RefObject<GridView | null>;
  grips: RefObject<HTMLDivElement | null>;
}) {
  const pull = (e: PointerEvent, end: boolean) => {
    // the cells keep the focus
    e.preventDefault();
    const v = view.current!;
    const { s } = v;
    const { r0, c0, r1, c1 } = s.area;
    const whole = wholeOf(s);
    if (whole === "cols") return stretch(v, e.nativeEvent, true, c1);
    if (whole === "rows") return stretch(v, e.nativeEvent, false, r1);
    const fixed = end ? { r: r0, c: c0 } : { r: r1, c: c1 };
    follow(
      v,
      e.nativeEvent,
      (x, y) => {
        const b = s.whole(rectOf(fixed, v.layout.cell(x, y)));
        s.select([b], { r: b.r0, c: b.c0 }, { r: b.r1, c: b.c1 });
      },
      () => {},
    );
  };
  return (
    <div
      ref={grips}
      aria-hidden
      className="pointer-events-none absolute inset-0 pointer-fine:hidden"
    >
      {[false, true].map((end) => (
        <button
          type="button"
          tabIndex={-1}
          key={String(end)}
          data-grip={end ? "end" : "start"}
          onPointerDown={(e) => pull(e, end)}
          // a tap is for the cell under it
          onClick={({ clientX, clientY }) =>
            view.current?.scroller.dispatchEvent(new MouseEvent("click", { clientX, clientY }))
          }
          className={cn(
            "pointer-events-auto absolute top-0 left-0 size-10 touch-none",
            end ? "-mt-2 -ml-2" : "-mt-8 -ml-8",
          )}
        >
          <span
            className={cn(
              "absolute size-3.5 rounded-full border-2 border-surface bg-selection",
              end ? "top-px left-px" : "right-px bottom-px",
            )}
          />
        </button>
      ))}
    </div>
  );
}

export function placeGrips(el: HTMLDivElement | null, s: Session, at: Layout) {
  if (!el) return;
  const b = at.box(s.area);
  const whole = wholeOf(s);
  const off = !!s.editing.open || !!s.chart || s.sel.areas.length > 1;
  const put = (grip: Element, x: number, y: number) => {
    const out =
      off || x < at.side - 1 || (whole !== "cols" && y < HEAD - 1) || x > at.w || y > at.h;
    (grip as HTMLElement).style.transform = `translate(${x}px, ${y}px)`;
    (grip as HTMLElement).style.visibility = out ? "hidden" : "";
  };
  const [start, end] = el.children;
  if (whole === "cols") put(end!, b.x + b.w, HEAD / 2);
  else if (whole === "rows") put(end!, at.side, b.y + b.h);
  else put(end!, b.x + b.w, b.y + b.h);
  put(start!, whole ? -1 : b.x, b.y);
}
