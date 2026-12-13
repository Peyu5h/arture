"use client";

import { type Entry, type Kind, type SetInfo, type Style, search } from "@arture/assets";
import type { Engine } from "@arture/engine";
import { cn, Input } from "@arture/ui";
import { Search, X } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import type { Viewport } from "../viewport";
import { ShapeGroups } from "./groups";
import { loadLibrary } from "./library";
import { PhotosTab } from "./photos";
import { place } from "./place";
import { TemplateGrid } from "./templates";
import { type TextPreset, TextPresets, textOps } from "./text-presets";
import { Tile } from "./tile";
import { UploadsTab } from "./uploads";

export type Tab = "templates" | "elements" | "text" | "uploads" | "photos" | "icons" | "stickers";
type Lib = Awaited<ReturnType<typeof loadLibrary>>;

const TABS: Record<
  Exclude<Tab, "text" | "templates" | "photos" | "uploads">,
  { title: string; kinds: Kind[]; cols: number; ideas: string[] }
> = {
  elements: {
    title: "Elements",
    kinds: ["shape", "illustration"],
    cols: 4,
    ideas: [
      "diwali",
      "wedding",
      "price",
      "frame",
      "divider",
      "badge",
      "pattern",
      "arrow",
      "speech",
    ],
  },
  icons: {
    title: "Icons",
    kinds: ["icon"],
    cols: 6,
    ideas: ["arrow", "heart", "home", "phone", "mail", "map", "calendar", "user", "check", "music"],
  },
  stickers: {
    title: "Stickers",
    kinds: ["sticker"],
    cols: 4,
    ideas: ["heart", "fire", "party", "star", "sun", "flower", "food", "travel", "cat", "happy"],
  },
};
const STEP = 120;
const TITLE: Record<Tab, string> = {
  templates: "Templates",
  elements: "Elements",
  uploads: "Uploads",
  photos: "Photos",
  icons: "Icons",
  stickers: "Stickers",
  text: "Text",
};
const STYLE_ITEMS: { value: Style | undefined; label: string }[] = [
  { value: undefined, label: "All" },
  { value: "line", label: "Line" },
  { value: "fill", label: "Fill" },
];

export function InsertPanel({
  tab,
  engine,
  pageId,
  vp,
  onClose,
}: {
  tab: Tab;
  engine: Engine;
  pageId: string;
  vp: Viewport;
  onClose: () => void;
}) {
  const [lib, setLib] = useState<Lib | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    loadLibrary().then(setLib, () => setFailed(true));
  }, []);

  const addText = (p: TextPreset) => {
    const page = engine.store.get(pageId)!;
    const c = vp.toWorld();
    const r = vp.apply(`Add ${p.label.toLowerCase()}`, textOps(p, pageId, c.x, c.y, page.w / 1080));
    const id = r.ids.tmp_1;
    if (id) engine.select([id]);
  };

  return (
    <section aria-label="Insert" className="flex h-full min-h-0 flex-col">
      <header className="flex h-10 shrink-0 items-center justify-between border-border border-b px-3">
        <h2 className="font-medium text-sm">{TITLE[tab]}</h2>
        <button
          type="button"
          aria-label="Close panel"
          onClick={onClose}
          className="grid size-6 place-items-center rounded-sm text-fg-muted hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
        >
          <X size={14} strokeWidth={1.5} />
        </button>
      </header>
      {tab === "templates" ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <TemplateGrid />
        </div>
      ) : tab === "uploads" ? (
        <UploadsTab vp={vp} engine={engine} pageId={pageId} />
      ) : tab === "photos" ? (
        <PhotosTab vp={vp} engine={engine} pageId={pageId} />
      ) : tab === "text" ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <TextPresets onPick={addText} />
        </div>
      ) : failed ? (
        <p role="alert" className="p-4 text-fg-muted text-xs">
          The asset library did not load. Check your connection and reopen the panel.
        </p>
      ) : (
        <Browse key={tab} tab={tab} lib={lib} onPick={(e) => void place(vp, engine, pageId, e)} />
      )}
    </section>
  );
}

function Browse({
  tab,
  lib,
  onPick,
}: {
  tab: Exclude<Tab, "text" | "templates" | "photos" | "uploads">;
  lib: Lib | null;
  onPick: (e: Entry) => void;
}) {
  const cfg = TABS[tab];
  const [query, setQuery] = useState("");
  const [style, setStyle] = useState<Style | undefined>();
  const [set, setSet] = useState<string | undefined>();
  const [shown, setShown] = useState(STEP);
  const q = useDeferredValue(query);
  const scroller = useRef<HTMLDivElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);

  const pool = useMemo(() => lib?.all.filter((e) => cfg.kinds.includes(e.kind)) ?? [], [lib, cfg]);
  // with no query the ideas lead, so the first screen is useful rather than alphabetical
  const base = useMemo(() => {
    if (tab === "elements") return pool;
    const lead = new Set(cfg.ideas.flatMap((w) => search(pool, w, {}, 8).hits));
    return [...lead, ...pool.filter((e) => !lead.has(e))];
  }, [pool, cfg, tab]);
  const sets = useMemo(
    () =>
      [...new Set(pool.map((e) => e.set))]
        .map((id) => lib?.sets.get(id))
        .filter((s): s is SetInfo => !!s),
    [pool, lib],
  );
  const result = useMemo(
    () => search(base, q, { style, set }, shown),
    [base, q, style, set, shown],
  );

  const reset = () => {
    setShown(STEP);
    scroller.current?.scrollTo({ top: 0 });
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

  const chips = q ? result.related : cfg.ideas;
  return (
    <>
      <div className="shrink-0 space-y-2 border-border border-b p-3">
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
            placeholder={`Search ${cfg.title.toLowerCase()}`}
            aria-label={`Search ${cfg.title.toLowerCase()}`}
            className="pl-7"
          />
        </div>
        {tab === "icons" && (
          <div className="flex items-center gap-1">
            {STYLE_ITEMS.map((s) => (
              <Chip
                key={s.label}
                on={style === s.value}
                onClick={() => {
                  reset();
                  setStyle(s.value);
                }}
              >
                {s.label}
              </Chip>
            ))}
            <span className="mx-1 h-4 w-px bg-border" />
            <select
              aria-label="Icon set"
              value={set ?? ""}
              onChange={(e) => {
                reset();
                setSet(e.target.value || undefined);
              }}
              className="h-6 min-w-0 flex-1 rounded-sm border border-border bg-surface px-1 text-fg-muted text-xs hover:border-border-strong focus-visible:outline-2 focus-visible:outline-ring"
            >
              <option value="">All sets</option>
              {sets.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        )}
        {chips.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {chips.map((w) => (
              <Chip
                key={w}
                onClick={() => {
                  reset();
                  setQuery(w);
                }}
              >
                {w}
              </Chip>
            ))}
          </div>
        )}
      </div>
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto p-2">
        {!lib ? (
          <Skeleton cols={cfg.cols} />
        ) : result.hits.length === 0 ? (
          <p className="px-2 py-6 text-center text-fg-muted text-xs">
            Nothing for “{q}”. Try a shorter word or one of the ideas above.
          </p>
        ) : tab === "elements" && !q && !set ? (
          <ShapeGroups
            hits={result.hits}
            vb={(e) => lib.sets.get(e.set)?.vb ?? 100}
            onPick={onPick}
          />
        ) : (
          <>
            <p className="px-1 pb-1.5 text-fg-subtle text-xs">
              {q ? "Best matches" : tab === "elements" ? "Shapes and illustrations" : "Popular"}
            </p>
            <div
              className="grid gap-1"
              style={{ gridTemplateColumns: `repeat(${cfg.cols}, minmax(0, 1fr))` }}
            >
              {result.hits.map((e) => (
                <Tile
                  key={e.id}
                  e={e}
                  vb={lib.sets.get(e.set)?.vb ?? 100}
                  big={cfg.cols < 5}
                  onPick={onPick}
                />
              ))}
            </div>
          </>
        )}
        <div ref={sentinel} className="h-px" />
      </div>
    </>
  );
}

function Chip({ on, onClick, children }: { on?: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "h-6 rounded-sm border px-2 text-xs transition-colors duration-(--duration-fast) focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active",
        on
          ? "border-fg bg-fg text-bg"
          : "border-border text-fg-muted hover:border-border-strong hover:text-fg",
      )}
    >
      {children}
    </button>
  );
}

function Skeleton({ cols }: { cols: number }) {
  return (
    <div
      aria-busy
      className="grid gap-2 p-1"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {[...Array(cols * 6).keys()].map((i) => (
        <span key={i} className="aspect-square animate-pulse rounded-xs bg-surface-hover" />
      ))}
    </div>
  );
}
