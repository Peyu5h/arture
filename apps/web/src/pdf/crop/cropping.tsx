import { Button, cn, SegmentedControl } from "@arture/ui";
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { pagesOf } from "../commands";
import type { PageNode, PdfSession } from "../session";
import { useSession } from "../use-session";
import { fitWidth, showPage } from "../view";
import { cropPages, LEAST, type Off, uncropPages } from "./crop";

const ROW = "flex gap-1.5 max-sm:w-full max-sm:[&>*]:flex-1";
const NONE: Off = [0, 0, 0, 0];
// the sides a handle pulls: top, right, bottom, left
const SIDES = ["Top", "Right", "Bottom", "Left"] as const;
const PULLS = [[0], [1], [2], [3], [0, 3], [0, 1], [2, 1], [2, 3]] as const;
const CURSORS = ["ns-resize", "ew-resize", "ns-resize", "ew-resize", "nwse-resize", "nesw-resize"];

// one side cut by this much, never so far that nothing is left
function pulled(page: PageNode, off: Off, side: number, by: number): Off {
  const across = side % 2 === 1;
  const room = (across ? page.w : page.h) - off[(side + 2) % 4]! - LEAST;
  const next = [...off] as Off;
  next[side] = Math.round(Math.min(room, Math.max(0, off[side]! + by)));
  return next;
}

// the page with its edges to be pulled in, over the stage until it is done
export function Cropping({ s, id }: { s: PdfSession; id: string }) {
  useSession(s);
  const page = s.pages.find((p) => p.id === id);
  const { vp } = s;
  const [off, setOff] = useState<Off>(NONE);
  const some = pagesOf(s).length;
  const [which, setWhich] = useState<"some" | "all">("some");
  // what fits one page may cut into another
  const [trimmed, setTrimmed] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!vp) return;
    showPage(vp, id);
    vp.fit();
    return () => fitWidth(vp);
  }, [vp, id]);
  useEffect(() => {
    if (!vp) return;
    vp.invalidate();
    return vp.onPaint(() => {
      const el = box.current;
      if (!el || !page) return;
      const { x, y, zoom } = vp.view;
      const [t, r, b, l] = off;
      el.style.transform = `translate(${(l - x) * zoom}px, ${(t - y) * zoom}px)`;
      el.style.width = `${(page.w - l - r) * zoom}px`;
      el.style.height = `${(page.h - t - b) * zoom}px`;
    });
  }, [vp, page, off]);
  useEffect(() => host.current?.focus(), []);
  if (!page || !vp) return null;

  const close = () => {
    s.set("cropping", null);
    vp.canvas.focus();
  };
  const idsOf = (pages: typeof which) => (pages === "all" ? s.pages.map((p) => p.id) : pagesOf(s));
  const ids = idsOf(which);
  const done = () => {
    cropPages(s, new Map(ids.map((p) => [p, off])));
    close();
  };
  const trim = (pages: readonly string[]) =>
    s.during("Looking for margins", async () => {
      const { sharedMargins } = await import("./margins");
      const all = s.pages.filter((p) => pages.includes(p.id));
      setOff((await sharedMargins(s, all)) ?? NONE);
      setTrimmed(true);
    });
  const pull = (e: PointerEvent, sides: readonly number[]) => {
    if (e.button) return;
    e.preventDefault();
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    setTrimmed(false);
    const from = { x: e.clientX, y: e.clientY };
    const move = (m: globalThis.PointerEvent) => {
      const [dx, dy] = [(m.clientX - from.x) / vp.view.zoom, (m.clientY - from.y) / vp.view.zoom];
      const by = [dy, -dx, -dy, dx];
      setOff(sides.reduce((now, side) => pulled(page, now, side, by[side]!), off));
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("lostpointercapture", () => el.removeEventListener("pointermove", move), {
      once: true,
    });
  };
  const nudge = (e: KeyboardEvent, side: number) => {
    const inward = ["ArrowDown", "ArrowLeft", "ArrowUp", "ArrowRight"][side];
    const outward = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"][side];
    const way = e.key === inward ? 1 : e.key === outward ? -1 : 0;
    if (!way) return;
    e.preventDefault();
    setTrimmed(false);
    setOff(pulled(page, off, side, way * (e.shiftKey ? 20 : 2)));
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: keys for the whole of it, each also a button
    <div
      ref={host}
      tabIndex={-1}
      data-own
      className="absolute inset-0 z-20 overflow-hidden outline-none"
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") close();
        else if (e.key === "Enter" && e.target === host.current) done();
      }}
    >
      <div
        ref={box}
        data-crop
        className="absolute top-0 left-0 outline-1 outline-selection shadow-[0_0_0_9999px_rgb(0_0_0/0.55)]"
      >
        {PULLS.map((sides, i) => {
          const [a, b] = sides as readonly [number, number?];
          const at = (near: number, far: number) =>
            a === near || b === near ? "0%" : a === far || b === far ? "100%" : "50%";
          const style = { top: at(0, 2), left: at(3, 1), cursor: CURSORS[i > 5 ? i - 2 : i] };
          const look = cn(
            "absolute -translate-1/2 touch-none rounded-full border border-black/40 bg-white after:absolute after:-inset-3",
            b !== undefined ? "size-3" : a % 2 ? "h-7 w-1.5" : "h-1.5 w-7",
          );
          const grab = (e: PointerEvent) => pull(e, sides);
          return b === undefined ? (
            <button
              key={sides.join()}
              type="button"
              aria-label={`${SIDES[a]} edge, ${off[a]} points cut`}
              onPointerDown={grab}
              onKeyDown={(e) => nudge(e, a)}
              className={cn(look, "focus-visible:outline-2 focus-visible:outline-ring")}
              style={style}
            />
          ) : (
            <span
              key={sides.join()}
              aria-hidden
              onPointerDown={grab}
              className={look}
              style={style}
            />
          );
        })}
      </div>
      <div className="absolute inset-x-0 bottom-3 flex justify-center px-3">
        <div
          role="toolbar"
          aria-label="Crop"
          className="flex flex-wrap items-center gap-1.5 rounded-md border border-border bg-surface p-1.5 max-sm:w-full"
        >
          <div className={ROW}>
            {s.pages.length > some && (
              <SegmentedControl
                label="Which pages"
                items={[
                  { value: "some", label: some > 1 ? `${some} pages` : "This page" },
                  { value: "all", label: "All pages" },
                ]}
                value={which}
                onChange={(next) => {
                  setWhich(next);
                  if (trimmed) void trim(idsOf(next));
                }}
              />
            )}
            <Button onClick={() => void trim(ids)}>Trim margins</Button>
            {page.source?.off && (
              <Button
                onClick={() => {
                  uncropPages(s, ids);
                  close();
                }}
              >
                Whole page
              </Button>
            )}
          </div>
          <div className={ROW}>
            <Button variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button variant="primary" disabled={off.every((v) => !v)} onClick={done}>
              Crop
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
