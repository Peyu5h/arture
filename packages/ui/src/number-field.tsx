"use client";

import { type ReactNode, useEffect, useState } from "react";
import { cn } from "./cn";

// inspector field: label glyph inside, commits on enter or blur, arrows step
export function NumberField({
  label,
  value,
  onCommit,
  step = 1,
  min,
  max,
  glyph,
  className,
}: {
  label: string;
  value: number;
  onCommit: (value: number) => void;
  step?: number;
  min?: number;
  max?: number;
  // shown in place of the label when the label is too long for the field
  glyph?: ReactNode;
  className?: string;
}) {
  const [draft, setDraft] = useState(String(round(value)));
  useEffect(() => setDraft(String(round(value))), [value]);

  const commit = (raw: string) => {
    const n = Number(raw);
    if (!Number.isFinite(n)) return setDraft(String(round(value)));
    const next = Math.min(max ?? n, Math.max(min ?? n, n));
    if (next !== value) onCommit(next);
    setDraft(String(round(next)));
  };

  return (
    <label
      className={cn(
        "group flex h-7 items-center gap-1.5 rounded-sm px-2 text-fg transition-colors duration-(--duration-fast) hover:bg-surface-hover focus-within:bg-surface focus-within:ring-1 focus-within:ring-ring",
        className,
      )}
    >
      <span className="flex w-3 shrink-0 justify-center text-2xs text-fg-subtle">
        {glyph ?? label}
      </span>
      <input
        aria-label={glyph ? label : undefined}
        inputMode="decimal"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit(e.currentTarget.value);
          else if (e.key === "Escape") setDraft(String(round(value)));
          else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            const d = (e.key === "ArrowUp" ? 1 : -1) * step * (e.shiftKey ? 10 : 1);
            commit(String(value + d));
          } else return;
          e.stopPropagation();
        }}
        className="w-full min-w-0 bg-transparent text-xs tabular-nums outline-none"
      />
    </label>
  );
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}
