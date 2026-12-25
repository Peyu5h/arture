import { cn } from "@arture/ui";
import { type ReactNode, useEffect, useId, useRef } from "react";

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-border border-b p-3">
      <h2 className="mb-2 truncate font-medium text-xs">{title}</h2>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-fg-muted text-xs">{label}</p>
      {children}
    </div>
  );
}

// react's onChange is the input event; the native change event is the release
function useRelease(fn: (value: string) => void) {
  const ref = useRef<HTMLInputElement>(null);
  const latest = useRef(fn);
  latest.current = fn;
  useEffect(() => {
    const el = ref.current!;
    const done = () => latest.current(el.value);
    el.addEventListener("change", done);
    return () => el.removeEventListener("change", done);
  }, []);
  return ref;
}

// shows every step while it moves and writes once when it is let go
export function Slider({
  label,
  value,
  min = 0,
  max,
  unit = "",
  onLive,
  onCommit,
}: {
  label: string;
  value: number;
  min?: number;
  max: number;
  unit?: string;
  onLive: (v: number) => void;
  onCommit: (v: number) => void;
}) {
  const id = useId();
  const ref = useRelease((v) => onCommit(Number(v)));
  return (
    <div className="flex h-7 min-w-0 flex-1 items-center gap-2 px-2 text-xs">
      <label htmlFor={id} className="w-14 shrink-0 text-fg-muted">
        {label}
      </label>
      <input
        ref={ref}
        id={id}
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onLive(Number(e.target.value))}
        className="h-1 min-w-0 flex-1 accent-fg"
      />
      <span className="w-9 shrink-0 text-right tabular-nums">
        {value}
        {unit}
      </span>
    </div>
  );
}

export function ColorRow({
  label,
  value,
  onLive,
  onCommit,
  bare,
}: {
  label: string;
  value: string;
  onLive: (c: string) => void;
  onCommit: (c: string) => void;
  // only the colour, for a toolbar
  bare?: boolean;
}) {
  const ref = useRelease(onCommit);
  return (
    <label
      title={bare ? label : undefined}
      className={cn(
        "relative flex h-7 items-center gap-2 rounded-sm focus-within:ring-1 focus-within:ring-ring hover:bg-surface-hover",
        bare ? "w-7 shrink-0 justify-center" : "px-2",
      )}
    >
      <span
        aria-hidden
        className="size-4 rounded-xs border border-border-strong"
        style={{ background: value }}
      />
      <input
        ref={ref}
        type="color"
        value={value.slice(0, 7)}
        onChange={(e) => onLive(e.target.value)}
        className="absolute inset-0 size-full cursor-default opacity-0"
        aria-label={label}
      />
      {!bare && (
        <span className="font-mono text-fg-muted text-xs uppercase">{value.slice(0, 7)}</span>
      )}
    </label>
  );
}
