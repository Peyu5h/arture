import { cn } from "@arture/ui";
import { GripVertical } from "lucide-react";
import { type KeyboardEvent, type PointerEvent, type ReactNode, useRef, useState } from "react";

type Held = { id: string; from: number; to: number; by: number; high: number };

// a list whose rows are dragged by their handle, or moved with the arrow keys while it has focus
export function Sort<T extends { id: string }>({
  items,
  label,
  name,
  onMove,
  className,
  children,
}: {
  items: readonly T[];
  label: string;
  // what a row is called, for those who hear it
  name: (item: T) => string;
  onMove: (id: string, to: number) => void;
  className?: string;
  children: (item: T, handle: ReactNode) => ReactNode;
}) {
  const list = useRef<HTMLUListElement>(null);
  const [held, setHeld] = useState<Held | null>(null);
  const start = useRef<{ y: number; rows: DOMRect[] }>(null);

  const down = (e: PointerEvent, id: string, from: number) => {
    if (e.button) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rows = [...list.current!.children].map((row) => row.getBoundingClientRect());
    start.current = { y: e.clientY, rows };
    setHeld({ id, from, to: from, by: 0, high: rows[from]!.height });
  };
  const move = (e: PointerEvent) => {
    if (!held || !start.current) return;
    const { y, rows } = start.current;
    const by = e.clientY - y;
    const own = rows[held.from]!;
    const middle = own.top + own.height / 2 + by;
    const above = rows.filter((r, i) => i !== held.from && r.top + r.height / 2 < middle).length;
    setHeld({ ...held, by, to: above });
  };
  const up = () => {
    if (held && held.to !== held.from) onMove(held.id, held.to);
    setHeld(null);
  };
  const key = (e: KeyboardEvent, id: string, at: number) => {
    const by = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
    if (!by) return;
    e.preventDefault();
    onMove(id, at + by);
  };
  const shift = (i: number) => {
    if (!held) return undefined;
    if (i === held.from) return `translateY(${held.by}px)`;
    if (i > held.from && i <= held.to) return `translateY(${-held.high}px)`;
    if (i < held.from && i >= held.to) return `translateY(${held.high}px)`;
    return undefined;
  };
  return (
    <ul ref={list} aria-label={label} className={className}>
      {items.map((item, i) => (
        <li
          key={item.id}
          style={{ transform: shift(i) }}
          className={cn(
            held && held.from !== i && "transition-transform duration-(--duration-fast)",
            held?.from === i && "relative z-10 bg-surface-hover",
          )}
        >
          {children(
            item,
            <button
              type="button"
              aria-label={`Move ${name(item)}`}
              title="Drag to move, or use the arrow keys"
              onPointerDown={(e) => down(e, item.id, i)}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={() => setHeld(null)}
              onKeyDown={(e) => key(e, item.id, i)}
              className="grid h-8 w-6 shrink-0 cursor-grab touch-none place-items-center rounded-sm text-fg-subtle hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:cursor-grabbing"
            >
              <GripVertical size={14} strokeWidth={1.5} aria-hidden />
            </button>,
          )}
        </li>
      ))}
    </ul>
  );
}
