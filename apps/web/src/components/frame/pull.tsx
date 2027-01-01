import { type PointerEvent, type RefObject, useRef, useState } from "react";

const HALF = 50;
const TALL = 88;

// the grip of a panel on a phone: dragged it is as tall as wanted, and far down it closes
export function Pull({
  panel,
  onClose,
}: {
  panel: RefObject<HTMLElement | null>;
  onClose: () => void;
}) {
  const from = useRef<{ y: number; height: number; moved: boolean } | null>(null);
  const [tall, setTall] = useState(false);
  const set = (percent: number) =>
    panel.current?.style.setProperty("--panel", `${Math.min(TALL, percent)}%`);
  const at = (e: PointerEvent) => {
    const { y, height } = from.current!;
    return ((height + y - e.clientY) / panel.current!.parentElement!.clientHeight) * 100;
  };
  return (
    <button
      type="button"
      aria-label={tall ? "Make the panel smaller" : "Make the panel taller"}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        from.current = { y: e.clientY, height: panel.current!.clientHeight, moved: false };
      }}
      onPointerMove={(e) => {
        const f = from.current;
        if (!f || (!f.moved && Math.abs(e.clientY - f.y) < 4)) return;
        f.moved = true;
        set(at(e));
      }}
      onPointerCancel={() => {
        from.current = null;
      }}
      onPointerUp={(e) => {
        if (!from.current?.moved) return;
        const to = at(e);
        setTall(to > (HALF + TALL) / 2);
        if (to < HALF / 2) {
          set(HALF);
          onClose();
        }
      }}
      onClick={() => {
        const dragged = from.current?.moved;
        from.current = null;
        if (dragged) return;
        set(tall ? HALF : TALL);
        setTall(!tall);
      }}
      className="-mb-2 relative z-1 grid h-5 shrink-0 touch-none place-items-center md:hidden"
    >
      <span className="h-1 w-9 rounded-full bg-border-strong" />
    </button>
  );
}
