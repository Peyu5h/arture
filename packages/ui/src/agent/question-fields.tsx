"use client";

import { Check } from "lucide-react";
import { cn } from "../cn";
import type { Ask, AskAnswer } from "./question";

const SWATCHES = ["#111111", "#ffffff", "#c2410c", "#b91c1c", "#ca8a04", "#15803d", "#1d4ed8"];
const ring = "focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2";
const iso = (d: Date) => d.toISOString().slice(0, 10);
function quickDates() {
  const t = new Date();
  const plus = (n: number) => {
    const d = new Date(t);
    d.setDate(t.getDate() + n);
    return iso(d);
  };
  return [
    ["Today", iso(t)],
    ["Tomorrow", plus(1)],
    ["This Saturday", plus((6 - t.getDay() + 7) % 7 || 7)],
  ] as const;
}

// options are full-width rows with a number key, like a command list
function Option({
  n,
  label,
  picked,
  multi,
  hint,
  onClick,
}: {
  n: number;
  label: string;
  picked: boolean;
  multi?: boolean;
  hint?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={picked}
      onClick={onClick}
      className={cn(
        "group flex h-7 w-full items-center gap-2 rounded-md border px-1.5 text-left transition-colors duration-(--duration-fast)",
        ring,
        picked
          ? "border-fg bg-surface-active"
          : "border-border hover:border-border-strong hover:bg-surface-hover active:bg-surface-active",
      )}
    >
      <span
        className={cn(
          "grid size-4 shrink-0 place-items-center border font-mono text-[10px] tabular-nums",
          "rounded-[4px]",
          picked
            ? "border-fg bg-fg text-bg"
            : "border-border-strong text-fg-subtle group-hover:text-fg-muted",
        )}
      >
        {picked && multi ? <Check size={10} strokeWidth={2.5} /> : n}
      </span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {hint && <span className="text-2xs text-fg-subtle">Suggested</span>}
    </button>
  );
}

export function Fields({
  q,
  value,
  onChange,
}: {
  q: Ask;
  value: AskAnswer;
  onChange: (a: AskAnswer) => void;
}) {
  const kind = q.kind ?? "one";
  const opts = q.options ?? [];
  const text = typeof value === "string" ? value : "";
  if ((kind === "one" || kind === "many") && opts.length) {
    const list = [value].flat();
    return (
      <div className="space-y-0.5">
        {opts.map((o, i) => {
          const picked = list.includes(o);
          return (
            <Option
              key={o}
              n={i + 1}
              label={o}
              picked={picked}
              multi={kind === "many"}
              hint={i === q.recommended}
              onClick={() =>
                onChange(kind === "one" ? o : picked ? list.filter((x) => x !== o) : [...list, o])
              }
            />
          );
        })}
      </div>
    );
  }
  if (kind === "date")
    return (
      <div className="flex flex-wrap items-center gap-1">
        {quickDates().map(([label, d]) => (
          <button
            key={label}
            type="button"
            aria-pressed={value === d}
            onClick={() => onChange(d)}
            className={cn(
              "h-7 rounded-md border px-2 transition-colors",
              ring,
              value === d
                ? "border-fg bg-surface-active"
                : "border-transparent bg-surface-hover hover:bg-surface-active",
            )}
          >
            {label}
          </button>
        ))}
        <input
          type="date"
          aria-label={q.q}
          value={text}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            "h-7 w-36 rounded-md border border-border bg-bg px-1.5 text-fg [color-scheme:light] dark:[color-scheme:dark]",
            ring,
          )}
        />
      </div>
    );
  if (kind === "color") {
    const sw = opts.filter((o) => /^#[0-9a-f]{6}$/i.test(o));
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {(sw.length ? sw : SWATCHES).map((c) => (
          <button
            key={c}
            type="button"
            aria-label={c}
            aria-pressed={value === c}
            onClick={() => onChange(c)}
            style={{ background: c }}
            className={cn(
              "size-6 rounded-md border border-border-strong transition-transform hover:scale-110 active:scale-95 focus-visible:outline-2 focus-visible:outline-ring",
              value === c && "ring-2 ring-fg ring-offset-1 ring-offset-surface",
            )}
          />
        ))}
        <input
          type="color"
          aria-label={`${q.q}, any colour`}
          value={text.startsWith("#") ? text : "#c2410c"}
          onChange={(e) => onChange(e.target.value)}
          className="h-6 w-8 cursor-pointer rounded-md border border-border bg-bg"
        />
      </div>
    );
  }
  return (
    <input
      type="text"
      aria-label={q.q}
      value={text}
      onChange={(e) => onChange(e.target.value)}
      placeholder="Type an answer"
      className={cn(
        "h-8 w-full rounded-md border border-border bg-bg px-2 placeholder:text-fg-subtle",
        ring,
      )}
    />
  );
}
