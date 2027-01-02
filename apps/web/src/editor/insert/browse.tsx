import { type Collection, type Entry, type Kind, Style, search } from "@arture/assets";
import { Input } from "@arture/ui";
import { Search } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useRelated } from "@/lib/use-related";
import { Shelf } from "./collections";
import { ShapeGroups } from "./groups";
import { Filter, Heading } from "./heading";
import type { Lib } from "./library";
import { Tile } from "./tile";

const TABS = {
  elements: {
    title: "Elements",
    kinds: ["shape", "illustration", "object"],
    // an idea is worth a sticker too, though browsing them has its own tab
    searched: ["shape", "illustration", "object", "sticker"],
    cols: 4,
    lead: [],
  },
  icons: {
    title: "Icons",
    kinds: ["icon"],
    searched: ["icon"],
    cols: 6,
    lead: ["arrow", "heart", "home", "phone", "mail", "map", "calendar", "user", "check", "music"],
  },
  stickers: {
    title: "Stickers",
    kinds: ["sticker"],
    searched: ["sticker", "object"],
    cols: 4,
    lead: ["heart", "fire", "party", "star", "sun", "flower", "food", "travel", "cat", "happy"],
  },
} satisfies Record<
  string,
  // lead: words whose best matches open the panel, a row each
  { title: string; kinds: Kind[]; searched: Kind[]; cols: number; lead: string[] }
>;
const STEP = 120;
export function Browse({
  tab,
  lib,
  onPick,
}: {
  tab: keyof typeof TABS;
  lib: Lib | null;
  onPick: (e: Entry) => void;
}) {
  const cfg = TABS[tab];
  const [query, setQuery] = useState("");
  const [style, setStyle] = useState<Style | undefined>();
  const [set, setSet] = useState<string | undefined>();
  const [shown, setShown] = useState(STEP);
  const [shelf, setShelf] = useState<Collection | null>(null);
  const q = useDeferredValue(query.trim());
  const { related, pending } = useRelated(q);
  const scroller = useRef<HTMLDivElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);

  const all = useMemo(() => {
    const pool = lib?.all.filter((e) => (cfg.searched as Kind[]).includes(e.kind)) ?? [];
    const lead = new Set(cfg.lead.flatMap((w) => search(pool, w, {}, cfg.cols).hits));
    return [...lead, ...pool.filter((e) => !lead.has(e))];
  }, [lib, cfg]);
  const { hits, sure } = useMemo(
    () =>
      q
        ? search(all, q, { style, set, related, sure: pending }, Number.POSITIVE_INFINITY)
        : search(
            all.filter((e) => (cfg.kinds as Kind[]).includes(e.kind)),
            "",
            { style, set },
            Number.POSITIVE_INFINITY,
          ),
    [all, cfg, q, style, set, related, pending],
  );

  const reset = () => {
    setShown(STEP);
    scroller.current?.scrollTo({ top: 0 });
  };

  const open = (c: Collection | null) => {
    setShelf(c);
    reset();
  };

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([hit]) => hit?.isIntersecting && setShown((n) => n + STEP),
      { root: scroller.current, rootMargin: "400px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const grid = (list: readonly Entry[], waiting = 0) => (
    <div
      className="grid gap-1 pb-3"
      style={{ gridTemplateColumns: `repeat(${cfg.cols}, minmax(0, 1fr))` }}
    >
      {list.map((e) => (
        <Tile key={e.id} e={e} set={lib?.sets.get(e.set)} big={cfg.cols < 5} onPick={onPick} />
      ))}
      {[...Array(waiting).keys()].map((i) => (
        <span key={i} className="aspect-square animate-pulse rounded-sm bg-a-3" />
      ))}
    </div>
  );
  const filtered = style || set;
  const filters = tab === "icons" && lib && (
    <span className="-mr-1 flex">
      <Filter
        label="Icon style"
        value={style}
        onChange={(v) => {
          reset();
          setStyle(Style.safeParse(v).data);
        }}
        options={[
          ["", "Any style"],
          ["line", "Line"],
          ["fill", "Solid"],
        ]}
      />
      <Filter
        label="Icon set"
        value={set}
        onChange={(v) => {
          reset();
          setSet(v);
        }}
        options={[
          ["", "All sets"],
          ...[...lib.sets.values()]
            .filter((s) => s.kind === "icon")
            .map((s) => [s.id, s.name] as const),
        ]}
      />
    </span>
  );

  return (
    <>
      <div className="shrink-0 border-border border-b p-3">
        <div className="relative">
          <Search
            size={14}
            strokeWidth={1.5}
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-fg-subtle"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => {
              reset();
              setQuery(e.target.value);
            }}
            placeholder={`Search ${cfg.title.toLowerCase()} or ideas`}
            aria-label={`Search ${cfg.title.toLowerCase()}`}
            className="pl-7"
          />
        </div>
      </div>
      <div
        ref={scroller}
        aria-busy={!lib || pending}
        className="min-h-0 flex-1 overflow-y-auto p-2"
      >
        {!lib ? (
          grid([], cfg.cols * 6)
        ) : !q ? (
          tab === "elements" ? (
            shelf ? (
              <Shelf of={shelf} lib={lib} onBack={() => open(null)} onPick={onPick} />
            ) : (
              <ShapeGroups hits={hits} shown={shown} lib={lib} onOpen={open} onPick={onPick} />
            )
          ) : (
            <>
              <Heading side={filters}>{filtered ? "All" : "Popular"}</Heading>
              {grid(hits.slice(0, shown))}
            </>
          )
        ) : hits.length === 0 && !pending ? (
          <div className="px-4 py-10 text-center text-xs">
            <p className="font-medium text-fg">Nothing for “{q}”</p>
            <p className="pt-1 text-fg-muted">
              {filtered
                ? "It may be in another set or style."
                : "Try the idea in one or two words."}
            </p>
            {filtered && (
              <button
                type="button"
                onClick={() => {
                  setStyle(undefined);
                  setSet(undefined);
                }}
                className="mt-3 h-7 rounded-sm border border-border px-2.5 text-fg transition-colors duration-(--duration-fast) hover:border-border-strong hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
              >
                Search all icons
              </button>
            )}
          </div>
        ) : (
          <>
            <Heading side={filters}>{sure > 0 ? "Best matches" : "Related"}</Heading>
            {sure > 0 && grid(hits.slice(0, Math.min(sure, shown)))}
            {(pending ? sure < cfg.cols * 6 : hits.length > sure && shown > sure) && (
              <>
                {sure > 0 && <Heading>Related</Heading>}
                {grid(hits.slice(sure, shown), pending ? cfg.cols * 3 : 0)}
              </>
            )}
          </>
        )}
        <div ref={sentinel} className="h-px" />
      </div>
    </>
  );
}
