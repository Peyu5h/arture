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

const row =
  "flex min-h-9 w-full items-center gap-2.5 rounded-[8px] px-2.5 text-left text-sm transition-colors duration-(--duration-fast)";

export function Fields({
  q,
  value,
  onChange,
  onEnter,
}: {
  q: Ask;
  value: AskAnswer;
  onChange: (a: AskAnswer) => void;
  onEnter: () => void;
}) {
  const kind = q.kind ?? "one";
  const opts = q.options ?? [];
  const text = typeof value === "string" ? value : "";
  const own = (label: string, plain?: boolean) => (
    <input
      type="text"
      aria-label={plain ? q.q : label}
      value={opts.includes(text) ? "" : text}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (e.key !== "Enter" || !text.trim()) return;
        e.preventDefault();
        onEnter();
      }}
      placeholder={label}
      className={cn(
        row,
        "border border-border bg-transparent outline-none placeholder:text-fg-subtle hover:border-border-strong focus:border-border-control",
      )}
    />
  );
  if ((kind === "one" || kind === "many") && opts.length) {
    const list = [value].flat();
    return (
      <div className="flex flex-col gap-1">
        {opts.map((o, i) => {
          const picked = list.includes(o);
          return (
            <button
              key={o}
              type="button"
              aria-pressed={picked}
              onClick={() =>
                onChange(kind === "one" ? o : picked ? list.filter((x) => x !== o) : [...list, o])
              }
              className={cn(
                row,
                ring,
                "group bg-surface-hover hover:bg-surface-selected active:bg-surface-selected",
                picked && "bg-surface-selected",
              )}
            >
              {kind === "many" && (
                <span
                  className={cn(
                    "grid size-4 shrink-0 place-items-center rounded-[4px] border",
                    picked ? "border-fg bg-fg text-bg" : "border-border-control",
                  )}
                >
                  {picked && <Check size={11} strokeWidth={2.5} />}
                </span>
              )}
              <span className="min-w-0 flex-1 truncate">{o}</span>
              {i === q.recommended && <span className="text-fg-subtle text-xs">Suggested</span>}
              {kind === "one" && (
                <kbd className="grid size-5 shrink-0 place-items-center rounded-[4px] border border-border-strong font-sans text-2xs text-fg-muted tabular-nums pointer-coarse:hidden">
                  {i + 1}
                </kbd>
              )}
            </button>
          );
        })}
        {kind === "one" && own("Something else")}
      </div>
    );
  }
  if (kind === "date")
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {quickDates().map(([label, d]) => (
          <button
            key={label}
            type="button"
            aria-pressed={value === d}
            onClick={() => onChange(d)}
            className={cn(
              "h-8 rounded-[8px] border px-2.5 text-sm transition-colors",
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
            "h-8 w-36 rounded-[8px] border border-border-strong bg-transparent px-2 text-fg text-sm [color-scheme:light] dark:[color-scheme:dark]",
            ring,
          )}
        />
      </div>
    );
  if (kind === "color") {
    const sw = opts.filter((o) => /^#[0-9a-f]{6}$/i.test(o));
    return (
      <div className="flex flex-wrap items-center gap-2">
        {(sw.length ? sw : SWATCHES).map((c) => (
          <button
            key={c}
            type="button"
            aria-label={c}
            aria-pressed={value === c}
            onClick={() => onChange(c)}
            style={{ background: c }}
            className={cn(
              "size-8 rounded-full border border-border-strong transition-transform hover:scale-110 active:scale-95 focus-visible:outline-2 focus-visible:outline-ring",
              value === c && "ring-2 ring-fg ring-offset-2 ring-offset-surface-raised",
            )}
          />
        ))}
        <input
          type="color"
          aria-label={`${q.q}, any colour`}
          value={text.startsWith("#") ? text : "#c2410c"}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-10 cursor-pointer rounded-[8px] border border-border bg-transparent"
        />
      </div>
    );
  }
  return own("Type your answer", true);
}
