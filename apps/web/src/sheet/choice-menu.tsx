import type { Cell } from "@arture/sheet";
import { cn, Input, Popover, PopoverContent, PopoverTrigger } from "@arture/ui";
import { Check } from "lucide-react";
import { useState } from "react";
import { choose } from "./actions";
import type { Session } from "./session";

// a short list is read faster than it is searched
const SHORT = 8;

// what can be chosen in a cell
export function ChoiceMenu({
  s,
  cell,
  at,
  onClose,
}: {
  s: Session;
  cell: Cell;
  at: DOMRect;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const check = s.sheet.checkAt(cell.r, cell.c);
  if (check?.kind !== "list") return null;
  const now = s.sheet.text(cell.r, cell.c);
  const found = check.options.filter((o) => o.text.toLowerCase().includes(query.toLowerCase()));
  const pick = (text: string) => {
    choose(s, text);
    onClose();
  };
  return (
    <Popover open onOpenChange={(o) => !o && onClose()}>
      <PopoverTrigger asChild>
        <span
          aria-hidden
          className="pointer-events-none fixed"
          style={{ left: at.x, top: at.y, width: at.width, height: at.height }}
        />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-56 p-1"
        aria-label="Choices"
        onOpenAutoFocus={(e) => {
          const on = (e.target as HTMLElement).querySelector<HTMLElement>("[aria-pressed=true]");
          if (!on) return;
          e.preventDefault();
          on.focus();
        }}
        onKeyDown={(e) => {
          const by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
          if (!by) return;
          e.preventDefault();
          const all = [...e.currentTarget.querySelectorAll<HTMLElement>("input, button")];
          all[all.indexOf(document.activeElement as HTMLElement) + by]?.focus();
        }}
      >
        {check.options.length > SHORT && (
          <Input
            aria-label="Search choices"
            placeholder="Search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && found[0] && pick(found[0].text)}
            className="mb-1 h-7"
          />
        )}
        <ul className="max-h-64 overflow-y-auto">
          {found.map((o) => (
            <Line key={o.text} on={o.text === now} onPick={() => pick(o.text)}>
              <span
                className={cn("truncate", o.color && "rounded-md px-1.5 text-neutral-900")}
                style={{ background: o.color }}
              >
                {o.text}
              </span>
            </Line>
          ))}
          {now && !query && (
            <Line on={false} onPick={() => pick("")}>
              <span className="text-fg-muted">Clear</span>
            </Line>
          )}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

function Line({
  on,
  onPick,
  children,
}: {
  on: boolean;
  onPick: () => void;
  children: React.ReactNode;
}) {
  return (
    <li>
      <button
        type="button"
        aria-pressed={on}
        onClick={onPick}
        className="flex h-7 w-full items-center gap-2 rounded-sm px-2 text-left text-xs hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:outline-none"
      >
        {children}
        {on && <Check size={14} strokeWidth={1.5} aria-hidden className="ml-auto shrink-0" />}
      </button>
    </li>
  );
}
