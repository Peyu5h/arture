"use client";

import { useEffect, useId, useRef, useState } from "react";

// an input that is dragged: `onMove` hears every step, `onDone` once when it is let go, so that
// one drag is one undo step. react's own change event is the first of the two
export function DragInput({
  onMove,
  onDone,
  ...props
}: Omit<React.ComponentProps<"input">, "onChange"> & {
  onMove: (v: string) => void;
  onDone: (v: string) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const el = ref.current;
    const say = () => el && done.current(el.value);
    el?.addEventListener("change", say);
    return () => el?.removeEventListener("change", say);
  }, []);
  return <input ref={ref} {...props} onChange={(e) => onMove(e.target.value)} />;
}

export function Slider({
  label,
  value,
  min,
  max,
  step,
  onMove,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  // shows a value on the canvas while it is dragged
  onMove?: (v: number) => void;
  onChange: (v: number) => void;
}) {
  const [draft, setDraft] = useState<number | null>(null);
  const at = draft ?? value;
  const id = useId();
  return (
    <label
      htmlFor={id}
      className="flex h-6 min-w-0 flex-1 items-center gap-2 text-fg-muted text-xs"
    >
      <span className="w-24 shrink-0 truncate">{label}</span>
      <DragInput
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={at}
        onMove={(v) => {
          setDraft(Number(v));
          onMove?.(Number(v));
        }}
        onDone={(v) => {
          setDraft(null);
          onChange(Number(v));
        }}
        className="h-1 min-w-0 flex-1 accent-fg"
      />
      <span aria-hidden className="w-7 shrink-0 text-right tabular-nums">
        {at}
      </span>
    </label>
  );
}
