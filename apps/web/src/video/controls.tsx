import { cn } from "@arture/ui";
import { ChevronDown } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";

// what the column on the right is about, level with the heads of the panels
export const Head = ({ title }: { title: string }) => (
  <h2 className="flex h-10 items-center truncate border-border border-b px-3 font-medium text-sm">
    {title}
  </h2>
);

export function Section({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="border-border border-b p-3">
      {title && <h3 className="mb-2 truncate font-medium text-xs">{title}</h3>}
      <div className="space-y-2">{children}</div>
    </section>
  );
}

// which ones were left open, for the next clip as well
const open = new Set<string>();
export function Fold({
  title,
  set,
  children,
}: {
  title: string;
  // something in it is in use
  set?: boolean;
  children: ReactNode;
}) {
  const [on, setOn] = useState(() => open.has(title));
  return (
    <section className="border-border border-b">
      <button
        type="button"
        aria-expanded={on}
        onClick={() => {
          if (on) open.delete(title);
          else open.add(title);
          setOn(!on);
        }}
        className="flex h-10 w-full items-center gap-2 px-3 font-medium text-xs hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 active:bg-surface-active"
      >
        {title}
        {set && !on && <span className="size-1.5 rounded-full bg-fg-subtle" title="In use" />}
        <ChevronDown
          size={14}
          strokeWidth={1.5}
          absoluteStrokeWidth
          aria-hidden
          className={cn(
            "ml-auto text-fg-subtle transition-transform duration-(--duration-fast)",
            on && "rotate-180",
          )}
        />
      </button>
      {on && <div className="space-y-2 px-3 pb-3">{children}</div>}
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
      <label htmlFor={id} className="w-16 shrink-0 text-fg-muted">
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
