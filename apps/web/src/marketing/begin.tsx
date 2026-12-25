"use client";

import { cn } from "@arture/ui";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { Card } from "@/components/cards";
import { TemplateThumb } from "@/components/template-thumb";
import { Reel } from "./reel";
import { Caption, Word } from "./scene";

const line = (w: string, c = "bg-fg/15") => (
  <span className={cn("block h-1.5 rounded-full", c)} style={{ width: w }} />
);

// one starting point per format; the art is drawn, so it moves on hover without loading anything
type Kind = { name: string; line: string; href?: string; art: ReactNode };
const film = (name: string) => `url(/landing/agents/film-${name}.webp)`;
// back to front
const DECKS = ["volcano-lesson", "bicycle-history", "pitch-deck"];
const kinds = (card: (slug: string) => Card): Kind[] => [
  {
    name: "Poster",
    line: "Print, events and sale boards",
    href: "/app?template=echo-lake",
    art: (
      <TemplateThumb
        card={card("echo-lake")}
        className="kind-lift h-full max-w-none ring-1 ring-a-5"
      />
    ),
  },
  {
    name: "Slide deck",
    line: "Pitches and talks, on brand",
    href: "/app?template=pitch-deck",
    art: (
      <div className="relative h-full w-[78%]">
        {DECKS.map((slug, i) => (
          <span
            key={slug}
            className="kind-fan absolute inset-x-0 top-1/2 aspect-video -translate-y-1/2 overflow-hidden rounded-[3px] ring-1 ring-a-5"
            style={{ "--i": 2 - i } as CSSProperties}
          >
            <TemplateThumb card={card(slug)} className="size-full" />
          </span>
        ))}
      </div>
    ),
  },
  {
    name: "Video",
    line: "Reels with titles, captions and music",
    href: "/app?make=video",
    art: (
      <div className="flex h-full w-[82%] flex-col gap-2.5 py-4">
        <span
          className="mx-auto aspect-9/16 min-h-0 flex-1 rounded-[3px] bg-center bg-cover"
          style={{ backgroundImage: film("oven") }}
        />
        <span className="relative flex h-7 gap-0.5">
          {["flour", "knead", "oven", "slice"].map((f) => (
            <span
              key={f}
              className="flex-1 rounded-[2px] bg-[length:44px_auto] bg-center"
              style={{ backgroundImage: film(f) }}
            />
          ))}
          <span className="kind-playhead absolute -inset-y-1 w-px bg-fg" />
        </span>
      </div>
    ),
  },
  {
    name: "Doc",
    line: "Notes and briefs with slash commands",
    href: "/app?make=doc",
    art: (
      <div className="kind-lift relative h-[86%] w-[62%] rounded-[3px] bg-[#fbf9f4] p-4">
        <span className="block font-display text-[#141210] text-base leading-none">
          Launch brief
        </span>
        <span className="mt-3 flex flex-col gap-1.5">
          {line("100%", "bg-[#141210]/15")}
          {line("88%", "bg-[#141210]/15")}
          {line("94%", "bg-[#141210]/15")}
        </span>
        <span className="kind-pop absolute top-[58%] left-[18%] flex w-[70%] flex-col gap-1 rounded-[3px] border border-[#141210]/10 bg-white p-1.5 text-[#141210] text-[9px]">
          <span className="rounded-[2px] bg-[#141210]/6 px-1">/ Table</span>
          <span className="px-1">/ Checklist</span>
          <span className="px-1">/ Ask Arture</span>
        </span>
      </div>
    ),
  },
  {
    name: "Photo",
    line: "Cut out, clean up, light and crop",
    href: "/app?make=photo",
    art: (
      <div className="relative aspect-[1200/1560] h-[88%] overflow-hidden rounded-[3px]">
        <span className="flow-checks" />
        {/* biome-ignore lint/performance/noImgElement: a layer that lifts on hover */}
        <img
          src="/landing/agents/cover-front.webp"
          alt=""
          loading="lazy"
          className="kind-lift absolute inset-0 size-full"
        />
      </div>
    ),
  },
  {
    name: "Sheet",
    line: "Budgets and plans the agent can read",
    art: (
      <div className="kind-lift w-[84%] overflow-hidden rounded-[3px] bg-surface-raised text-[9px] tabular-nums ring-1 ring-border">
        <span className="flex gap-2 border-border border-b px-2 py-1 font-mono text-fg-subtle">
          <span>fx</span>
          <span className="text-fg">=SUM(B2:B4)</span>
        </span>
        {[
          ["Quartet", "900"],
          ["Hall", "650"],
          ["Sound", "400"],
          ["Total", "1,950"],
        ].map(([a, b]) => (
          <span
            key={a}
            className="grid grid-cols-2 border-border border-b last:border-0 last:bg-selection/15"
          >
            <span className="border-border border-r px-2 py-1">{a}</span>
            <span className="px-2 py-1 text-right">{b}</span>
          </span>
        ))}
      </div>
    ),
  },
];

const tile = "flex h-full flex-col gap-5 p-6 md:p-8";
function Tile({ name, line, href, art }: Kind) {
  return (
    <>
      <div className="flex h-52 items-center justify-center overflow-hidden rounded-sm bg-canvas">
        {art}
      </div>
      <div className="flex items-baseline gap-3">
        <h3 className="font-display text-3xl">{name}</h3>
        {href ? (
          <ArrowUpRight
            size={18}
            strokeWidth={1.5}
            absoluteStrokeWidth
            className="ml-auto self-center text-fg-subtle transition-[color,rotate] duration-(--duration-base) group-hover:rotate-45 group-hover:text-fg"
          />
        ) : (
          <span className="ml-auto font-mono text-2xs text-fg-subtle uppercase tracking-wide">
            Next
          </span>
        )}
      </div>
      <p className="-mt-3 text-fg-muted">{line}</p>
    </>
  );
}

export function BeginScene({ cards }: { cards: Card[] }) {
  const half = Math.ceil(cards.length / 2);
  return (
    <section id="begin" aria-label="Begin" className="border-border border-t py-28">
      <div className="mx-auto flex max-w-360 flex-wrap items-end justify-between gap-8 px-6 md:px-10">
        <Word text="Begin" />
        <Caption n="06" word="Begin">
          Start with a sentence, a blank page in any size, a template or a file you already have.
        </Caption>
      </div>
      <ul className="mx-auto mt-14 grid max-w-360 gap-px border-border border-y bg-border sm:grid-cols-2 md:border-x lg:grid-cols-3">
        {kinds((slug) => cards.find((c) => c.slug === slug)!).map((k) => (
          <li key={k.name} className="bg-bg">
            {k.href ? (
              <Link
                href={k.href}
                className={cn(
                  tile,
                  "kind group transition-colors duration-(--duration-base) hover:bg-surface focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 active:bg-surface-active",
                )}
              >
                <Tile {...k} />
              </Link>
            ) : (
              <div className={tile}>
                <Tile {...k} />
              </div>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-16 grid gap-4">
        <Reel items={cards.slice(0, half)} />
        <Reel items={cards.slice(half)} reverse />
      </div>
    </section>
  );
}
