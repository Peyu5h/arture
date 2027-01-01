import { cn, Input } from "@arture/ui";
import { find } from "@arture/video/library";
import { Search } from "lucide-react";
import { type KeyboardEvent, type ReactNode, useState } from "react";
import { ARROWS } from "../arrows";

export function SearchField({
  what,
  value,
  onChange,
}: {
  what: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="relative">
      <Search
        size={14}
        strokeWidth={1.5}
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-fg-subtle"
      />
      <Input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={`Search ${what}`}
        aria-label={`Search ${what}`}
        className="pl-7"
      />
    </div>
  );
}

export function Nothing({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="px-4 py-10 text-center text-xs">
      <p className="font-medium text-fg">{title}</p>
      <p className="pt-1 text-fg-muted">{children}</p>
    </div>
  );
}

// arrows go from tile to tile the way they are laid out
export function byArrows(e: KeyboardEvent<HTMLElement>) {
  const [x, y] = ARROWS[e.key] ?? [0, 0];
  const from = e.target as HTMLElement;
  if ((!x && !y) || !from.matches("[data-tile]")) return;
  const all = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-tile]")];
  const a = from.getBoundingClientRect();
  let best: HTMLElement | undefined;
  let least = Number.POSITIVE_INFINITY;
  for (const el of all) {
    const b = el.getBoundingClientRect();
    const [dx, dy] = [b.left - a.left, b.top - a.top];
    const [along, off] = x ? [dx * x, Math.abs(dy)] : [dy * y, Math.abs(dx)];
    if (along < 4 || (x && off > 4)) continue;
    if (along + off * 3 < least) [best, least] = [el, along + off * 3];
  }
  // the end of a row goes on with the next
  if (!best && x) best = all[all.indexOf(from) + x];
  if (!best) return;
  e.preventDefault();
  e.stopPropagation();
  best.focus();
  best.scrollIntoView({ block: "nearest" });
}

// a panel of things to add in groups, with a field to search them by their words, or in a way of
// their own
export function Shelf<T extends { id: string; name: string; about: string; group: string }>({
  what,
  items,
  groups,
  top,
  empty,
  className,
  useHits = find,
  children,
}: {
  what: string;
  items: readonly T[];
  groups: readonly string[];
  top?: ReactNode;
  empty: string;
  className?: string;
  useHits?: (items: readonly T[], query: string) => readonly T[];
  children: (item: T) => ReactNode;
}) {
  const [query, setQuery] = useState("");
  const q = query.trim();
  const hits = useHits(items, q);
  const list = (title: string, of: readonly T[]) =>
    of.length > 0 && (
      <section key={title} aria-label={title} className="pb-4">
        <h3 className="pb-1.5 text-fg-subtle text-xs">{title}</h3>
        <ul className={cn("grid grid-cols-2 gap-x-2 gap-y-2.5", className)}>
          {of.map((item) => (
            <li key={item.id} className="min-w-0">
              {children(item)}
            </li>
          ))}
        </ul>
      </section>
    );
  return (
    <>
      <div className="shrink-0 space-y-2 border-border border-b p-3">
        <SearchField what={what} value={query} onChange={setQuery} />
        {top}
      </div>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: arrows between the buttons in it */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3" onKeyDown={byArrows}>
        {q ? (
          hits.length ? (
            list("Best matches", hits)
          ) : (
            <Nothing title={`Nothing for “${q}”`}>{empty}</Nothing>
          )
        ) : (
          groups.map((g) =>
            list(
              g,
              items.filter((i) => i.group === g),
            ),
          )
        )}
      </div>
    </>
  );
}
