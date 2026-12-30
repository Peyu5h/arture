import { find, type Query, replace, search } from "@arture/sheet";
import { Button, cn, Input } from "@arture/ui";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { icon, tool } from "./bar/icons";
import { inTurns } from "./in-turns";
import type { Session } from "./session";
import { useSteps } from "./use-session";

const OPTIONS: [keyof Query, string][] = [
  ["exact", "Match case"],
  ["whole", "Whole cell"],
  ["formulas", "In formulas"],
];

export function Find({
  s,
  replacing,
  onClose,
}: {
  s: Session;
  replacing: boolean;
  onClose: () => void;
}) {
  useSteps(s);
  const [q, setQ] = useState<Query>({ text: "" });
  const [by, setBy] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const { sheet } = s;
  const hits = s.find?.hits ?? [];
  const at = s.find?.at ?? 0;

  const turn = useRef(0);
  const look = async (next: Query, from = s.sel.at) => {
    const mine = ++turn.current;
    const found = await inTurns(search(sheet, next), () => mine !== turn.current);
    if (!found) return;
    // the next one from where one is
    const i = found.findIndex((h) => h.r > from.r || (h.r === from.r && h.c >= from.c));
    s.find = next.text ? { hits: found, at: Math.max(0, i) } : null;
    const hit = found[Math.max(0, i)];
    if (hit) s.go(hit);
    else s.changed();
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: another sheet is searched anew
  useEffect(() => {
    if (q.text) look(q);
  }, [sheet.id]);
  useEffect(() => {
    field.current?.focus();
    field.current?.select();
    return () => void turn.current++;
  }, []);

  const go = (to: number) => {
    if (!hits.length || !s.find) return;
    s.find.at = (to + hits.length) % hits.length;
    s.go(hits[s.find.at]!);
  };
  const change = (all: boolean) => {
    replace(s.book, sheet, all ? find(sheet, q) : hits.slice(at, at + 1), q, by);
    look(q);
  };
  const set = (patch: Partial<Query>) => {
    const next = { ...q, ...patch };
    setQ(next);
    look(next);
  };
  return (
    <search
      aria-label={replacing ? "Find and replace" : "Find"}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
      className="absolute top-2 right-4 z-(--z-float) w-80 max-w-[calc(100%-2rem)] rounded-md border border-border bg-surface-raised p-2 shadow-md"
    >
      <div className="flex items-center gap-1">
        <Input
          ref={field}
          aria-label="Find"
          placeholder="Find"
          value={q.text}
          onChange={(e) => set({ text: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === "Enter") go(at + (e.shiftKey ? -1 : 1));
          }}
          className="h-7 min-w-0 flex-1"
        />
        <output className="w-16 text-center text-fg-muted text-xs tabular-nums">
          {q.text ? (hits.length ? `${at + 1} of ${hits.length}` : "None") : ""}
        </output>
        <button
          type="button"
          aria-label="Previous"
          className={tool}
          disabled={!hits.length}
          onClick={() => go(at - 1)}
        >
          <ChevronUp {...icon} />
        </button>
        <button
          type="button"
          aria-label="Next"
          className={tool}
          disabled={!hits.length}
          onClick={() => go(at + 1)}
        >
          <ChevronDown {...icon} />
        </button>
        <button type="button" aria-label="Close" className={tool} onClick={onClose}>
          <X {...icon} />
        </button>
      </div>
      {replacing && (
        <div className="mt-2 flex items-center gap-1">
          <Input
            aria-label="Replace with"
            placeholder="Replace with"
            value={by}
            onChange={(e) => setBy(e.target.value)}
            className="h-7 min-w-0 flex-1"
          />
          <Button size="sm" disabled={!hits.length} onClick={() => change(false)}>
            Replace
          </Button>
          <Button size="sm" disabled={!hits.length} onClick={() => change(true)}>
            All
          </Button>
        </div>
      )}
      <div className="mt-2 flex gap-1">
        {OPTIONS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={!!q[key]}
            onClick={() => set({ [key]: !q[key] })}
            className={cn(
              "h-6 rounded-sm px-2 text-fg-muted text-xs hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring",
              q[key] && "bg-surface-active text-fg",
            )}
          >
            {label}
          </button>
        ))}
      </div>
    </search>
  );
}
