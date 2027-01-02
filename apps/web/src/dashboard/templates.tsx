"use client";

import type { Template } from "@arture/templates";
import { Button, cn } from "@arture/ui";
import { useState } from "react";
import type { Card } from "@/components/cards";
import { TemplateThumb } from "@/components/template-thumb";
import { fits, type Picked, WishFilters } from "./wishes";

// two or three screens of them; the rest wait for a press
const MOST = 40;

const LABEL: Record<Template["format"], string> = {
  square: "Post",
  portrait: "Portrait",
  story: "Story",
  slides: "Slides",
  a4: "A4",
  banner: "Banner",
  thumbnail: "Thumbnail",
  poster: "Poster",
  invite: "Invite",
  card: "Card",
  cover: "Cover",
};

// the filters, and the formats and tags each one shows
export type Filters = Record<string, readonly string[]>;

export function TemplatesRow({
  cards,
  filters,
  onUse,
}: {
  cards: Card[];
  filters: Filters;
  onUse: (t: Card) => void;
}) {
  const [filter, setFilter] = useState("All");
  const tags = filters[filter];
  const [picked, setPicked] = useState<Picked>({});
  const [all, setAll] = useState(false);
  const kept = tags
    ? cards.filter((t) => tags.some((k) => t.format === k || t.tags.includes(k)))
    : cards;
  // where there are posters for days, those come first and can be narrowed down
  const wishes = tags ? kept.filter((t) => t.wish) : [];
  const fitting = wishes.length
    ? [...wishes, ...kept.filter((t) => !t.wish)].filter((t) => fits(t, picked))
    : kept;
  const shown = all ? fitting : fitting.slice(0, MOST);
  // a row of only slides or banners needs no tall cards
  const wide = shown.every((t) => t.w > t.h);
  return (
    <section id="templates" aria-labelledby="templates-h" className="mt-12 scroll-mt-16">
      <h2 id="templates-h" className="flex items-baseline gap-2 font-semibold text-sm">
        Templates
        <span className="font-normal text-fg-subtle text-xs">
          Fully editable, every layer stays yours
        </span>
      </h2>
      <fieldset aria-label="Filter templates" className="mt-3 flex flex-wrap gap-1">
        {["All", ...Object.keys(filters)].map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => {
              setFilter(f);
              setPicked({});
              setAll(false);
            }}
            className={cn(
              "h-7 rounded-sm px-2.5 text-xs transition-colors duration-(--duration-fast) focus-visible:outline-2 focus-visible:outline-ring",
              filter === f
                ? "bg-fg text-bg"
                : "text-fg-muted hover:bg-surface-hover hover:text-fg active:bg-surface-active",
            )}
          >
            {f}
          </button>
        ))}
      </fieldset>
      {wishes.length > 0 && <WishFilters cards={wishes} picked={picked} onPick={setPicked} />}
      <ul
        className={cn(
          "mt-4 gap-3",
          // on a phone a strip to swipe, until all are asked for
          all
            ? "grid grid-cols-2"
            : "-mx-6 flex snap-x scroll-px-6 overflow-x-auto px-6 pb-2 sm:mx-0 sm:grid sm:overflow-visible sm:px-0 sm:pb-0",
          wide ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-3 lg:grid-cols-5",
        )}
      >
        {shown.map((t) => (
          <li
            key={t.slug}
            className={cn("shrink-0 snap-start sm:w-auto", !all && (wide ? "w-64" : "w-40"))}
          >
            <button
              type="button"
              onClick={() => onUse(t)}
              className="group block w-full rounded-md text-left focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4"
            >
              <span
                className={cn(
                  "flex items-center justify-center overflow-hidden rounded-md border border-border bg-canvas p-4 transition-colors duration-(--duration-fast) group-hover:border-border-control group-active:bg-surface-active",
                  wide ? "aspect-16/10" : "aspect-4/5",
                )}
              >
                <TemplateThumb
                  card={t}
                  className="ring-1 ring-a-5 transition-transform duration-(--duration-slow) ease-(--ease-out) group-hover:scale-103"
                />
              </span>
              <span className="mt-2.5 block truncate font-medium text-sm">{t.title}</span>
              <span className="block text-fg-muted text-xs tabular-nums">
                {LABEL[t.format]} · {t.pages > 1 ? `${t.pages} pages` : `${t.w} × ${t.h}`}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {fitting.length > shown.length && (
        <Button variant="secondary" className="mt-4" onClick={() => setAll(true)}>
          Show all {fitting.length}
        </Button>
      )}
    </section>
  );
}
