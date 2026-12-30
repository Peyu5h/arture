"use client";

import { FONTS } from "@arture/templates";
import { cn, Input, Popover, PopoverContent, PopoverTrigger } from "@arture/ui";
import { ChevronDown, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { fontLabel } from "@/lib/brought-fonts";
import {
  CATALOGUE,
  type CatalogueFont,
  ensureFont,
  type FontCategory,
  OFFICE,
} from "@/lib/font-catalogue";

type Pick = { family: string; weight: number };
const BRAND: (Pick & { cat: FontCategory })[] = [
  { ...FONTS.sans, cat: "Sans" },
  { ...FONTS.grotesk, cat: "Sans" },
  { ...FONTS.serif, cat: "Serif" },
  { ...FONTS.soft, cat: "Serif" },
  { ...FONTS.wide, cat: "Display" },
  { ...FONTS.poster, cat: "Display" },
  { ...FONTS.mono, cat: "Mono" },
];
type Row = Pick & { cat: FontCategory; note?: string | undefined; sample?: string | undefined };
const ALL: Row[] = [
  ...BRAND.map((b) => ({ family: b.family, weight: b.weight, cat: b.cat })),
  ...[...CATALOGUE, ...OFFICE].map((c: CatalogueFont) => ({
    family: c.family,
    weight: c.weight,
    cat: c.cat,
    note: c.note,
    sample: c.sample,
  })),
];
const CATS: (FontCategory | "All")[] = [
  "All",
  "Sans",
  "Serif",
  "Display",
  "Script",
  "Mono",
  "World",
];

// every family previews in itself; opening the list fetches the faces it shows
export function FontPicker({
  value,
  onPick,
  label = "Font",
}: {
  value: string;
  onPick: (p: Pick) => void;
  label?: string;
}) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<(typeof CATS)[number]>("All");
  const list = useMemo(
    () =>
      ALL.filter(
        (f) =>
          (cat === "All" || f.cat === cat) &&
          `${f.family} ${f.note ?? ""}`.toLowerCase().includes(q.trim().toLowerCase()),
      ),
    [q, cat],
  );
  return (
    <Popover>
      <PopoverTrigger
        aria-label={`${label}: ${fontLabel(value)}`}
        className="flex h-7 w-24 shrink-0 items-center justify-between gap-1 rounded-sm px-1.5 text-left text-xs sm:w-36 hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span className="truncate" style={{ fontFamily: `"${value}"` }}>
          {fontLabel(value)}
        </span>
        <ChevronDown size={12} strokeWidth={1.5} className="shrink-0 text-fg-muted" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64">
        <div className="space-y-2 border-border border-b p-2">
          <div className="relative">
            <Search
              size={13}
              strokeWidth={1.5}
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-fg-subtle"
            />
            <Input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search fonts"
              aria-label="Search fonts"
              className="h-7 pl-7 text-xs"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {CATS.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={cat === c}
                onClick={() => setCat(c)}
                className={cn(
                  "h-5 rounded-xs px-1.5 text-[11px] focus-visible:outline-2 focus-visible:outline-ring",
                  cat === c
                    ? "bg-fg text-bg"
                    : "text-fg-muted hover:bg-surface-hover hover:text-fg",
                )}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        <ul className="max-h-72 overflow-y-auto p-1">
          {list.map((f) => (
            <FontRow key={f.family} font={f} on={f.family === value} onPick={onPick} />
          ))}
          {list.length === 0 && (
            <li className="px-2 py-4 text-center text-fg-muted text-xs">No font by that name.</li>
          )}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

// a family is fetched when its row scrolls into the list, not when the picker opens
function FontRow({ font: f, on, onPick }: { font: Row; on: boolean; onPick: (p: Pick) => void }) {
  const ref = useRef<HTMLLIElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) {
        void ensureFont(f.family);
        io.disconnect();
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, [f.family]);
  return (
    <li ref={ref}>
      <button
        type="button"
        onClick={() => void ensureFont(f.family).then(() => onPick(f))}
        className={cn(
          "flex h-8 w-full items-center justify-between rounded-sm px-2 text-left hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring",
          on && "bg-surface-active",
        )}
      >
        <span
          className="truncate text-[15px]"
          style={{ fontFamily: `"${f.family}"`, fontWeight: f.weight }}
        >
          {f.family}
        </span>
        {f.sample ? (
          <span
            title={f.note}
            className="ml-2 shrink-0 truncate text-[13px] text-fg-muted"
            style={{ fontFamily: `"${f.family}"` }}
          >
            {f.sample}
          </span>
        ) : (
          <span className="text-[11px] text-fg-subtle">{f.cat}</span>
        )}
      </button>
    </li>
  );
}
