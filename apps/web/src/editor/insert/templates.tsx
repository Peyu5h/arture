"use client";

import { TEMPLATES } from "@arture/templates";
import { Input } from "@arture/ui";
import { Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { cardOf } from "@/components/cards";
import { TemplateThumb } from "@/components/template-thumb";
import { useTemplateSearch } from "@/lib/use-template-search";
import { Filter, Heading } from "./heading";

const CARDS = TEMPLATES.map(cardOf);
const BY_SLUG = new Map(CARDS.map((c) => [c.slug, c]));
const title = (s: string) => s[0]!.toUpperCase() + s.slice(1);

export function TemplatesTab() {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<string>();
  const [colour, setColour] = useState<string>();
  const found = useTemplateSearch(query, { kind, colour });
  const q = query.trim();
  const cards = found ? found.hits.flatMap((h) => BY_SLUG.get(h.id) ?? []) : q ? [] : CARDS;
  // while there are sure matches the rest waits below them
  const sure = q && found ? found.sure : cards.length;
  const options = (all: string, counts: Record<string, number> = {}) => [
    ["", all] as const,
    ...Object.keys(counts).map((v) => [v, `${title(v)} (${counts[v]})`] as const),
  ];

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
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search templates"
            aria-label="Search templates"
            className="pl-7"
          />
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        <Heading
          side={
            <span className="-mr-1 flex">
              <Filter
                label="Template kind"
                value={kind}
                onChange={setKind}
                options={options("Any kind", found?.facets.kind)}
              />
              <Filter
                label="Template colour"
                value={colour}
                onChange={setColour}
                options={options("Any colour", found?.facets.colour)}
              />
            </span>
          }
        >
          {!q ? "Templates" : sure ? "Best matches" : cards.length ? "Closest" : "Templates"}
        </Heading>
        {found && !cards.length ? (
          <p className="px-4 py-10 text-center text-fg-muted text-xs">
            No template for this yet. Ask Arture to make it.
          </p>
        ) : (
          <>
            <Grid cards={cards.slice(0, sure || undefined)} />
            {sure > 0 && cards.length > sure && (
              <>
                <Heading>Close</Heading>
                <Grid cards={cards.slice(sure)} />
              </>
            )}
          </>
        )}
      </div>
    </>
  );
}

// a template starts a new design, so the current one is never overwritten
function Grid({ cards }: { cards: typeof CARDS }) {
  return (
    <ul className="grid grid-cols-2 gap-2 p-1 pb-3">
      {cards.map((t) => (
        <li key={t.slug}>
          <Link
            href={`/app?template=${t.slug}`}
            title={`Start a new design from ${t.title}`}
            className="group block rounded-sm focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
          >
            <span className="flex aspect-4/5 items-center justify-center overflow-hidden rounded-sm border border-border bg-canvas p-2 transition-colors duration-(--duration-fast) group-hover:border-border-control group-active:bg-surface-active">
              <TemplateThumb card={t} className="ring-1 ring-a-5" />
            </span>
            <span className="mt-1 block truncate text-fg-muted text-xs group-hover:text-fg">
              {t.title}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
