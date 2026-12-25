import { choices, type FilterRule, filterBy, TESTS } from "@arture/sheet";
import {
  Button,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@arture/ui";
import { ArrowDownAZ, ArrowUpAZ } from "lucide-react";
import { useMemo, useState } from "react";
import { sortBy } from "./actions";
import type { Session } from "./session";

const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true };
const SHOWN = 200;
type How = keyof typeof TESTS;

// sorts by one column and chooses which of its rows are shown
export function FilterMenu({
  s,
  c,
  at,
  onClose,
}: {
  s: Session;
  c: number;
  at: DOMRect;
  onClose: () => void;
}) {
  const { sheet } = s;
  const old = sheet.filter?.by[sheet.cols.id(c)];
  const all = useMemo(() => choices(sheet, c), [sheet, c]);
  const [not, setNot] = useState(() => new Set(old?.not));
  const [how, setHow] = useState<How | "any">(old?.test?.how ?? "any");
  const [to, setTo] = useState(old?.test?.to ?? "");
  const [query, setQuery] = useState("");
  const found = all.filter((v) => v.toLowerCase().includes(query.toLowerCase()));
  const bare = how === "empty" || how === "full";

  const apply = () => {
    const test = how !== "any" && (bare || to.trim()) ? { how, to } : undefined;
    const rule: FilterRule = { ...(not.size && { not: [...not] }), ...(test && { test }) };
    filterBy(s.book, sheet, c, not.size || test ? rule : null);
    onClose();
  };
  const reset = () => {
    filterBy(s.book, sheet, c, null);
    onClose();
  };
  const sort = (down: boolean) => {
    sortBy(s, down, c);
    onClose();
  };
  const turn = (v: string) => {
    const next = new Set(not);
    if (!next.delete(v)) next.add(v);
    setNot(next);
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
      <PopoverContent align="end" className="w-64" aria-label="Filter">
        <div className="border-border border-b p-1">
          {[false, true].map((down) => (
            <button
              key={String(down)}
              type="button"
              onClick={() => sort(down)}
              className="flex h-7 w-full items-center gap-2 rounded-sm px-2 text-left hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring"
            >
              {down ? <ArrowUpAZ {...icon} /> : <ArrowDownAZ {...icon} />}
              {down ? "Sort Z to A" : "Sort A to Z"}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-2 p-2">
          <Select value={how} onValueChange={(v) => setHow(v as How)}>
            <SelectTrigger aria-label="Condition">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="any">Any value</SelectItem>
              {Object.entries(TESTS).map(([k, label]) => (
                <SelectItem key={k} value={k}>
                  {`${label[0]!.toUpperCase()}${label.slice(1)}`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {how !== "any" && !bare && (
            <Input
              aria-label="Compare with"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && apply()}
              className="h-7"
            />
          )}
          <Input
            aria-label="Search values"
            placeholder="Search values"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-7"
          />
          <div className="flex gap-3 px-1 text-xs">
            <button
              type="button"
              className="text-link hover:underline"
              onClick={() => setNot(new Set([...not].filter((v) => !found.includes(v))))}
            >
              Select all
            </button>
            <button
              type="button"
              className="text-link hover:underline"
              onClick={() => setNot(new Set([...not, ...found]))}
            >
              Clear
            </button>
          </div>
          <ul aria-label="Values" className="max-h-48 overflow-y-auto">
            {found.slice(0, SHOWN).map((v) => (
              <li key={v}>
                <label className="flex h-7 items-center gap-2 rounded-sm px-1 hover:bg-surface-hover">
                  <input
                    type="checkbox"
                    checked={!not.has(v)}
                    onChange={() => turn(v)}
                    className="size-3.5 accent-(--accent)"
                  />
                  <span className="truncate">{v || "(empty)"}</span>
                </label>
              </li>
            ))}
            {found.length > SHOWN && (
              <li className="px-1 py-1 text-fg-subtle text-xs">
                {found.length - SHOWN} more, search to find them
              </li>
            )}
          </ul>
        </div>
        <div className="flex justify-end gap-2 border-border border-t p-2">
          <Button variant="ghost" onClick={reset}>
            Reset
          </Button>
          <Button variant="primary" onClick={apply}>
            Apply
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
