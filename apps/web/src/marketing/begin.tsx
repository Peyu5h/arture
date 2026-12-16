"use client";

import { getTemplate, TEMPLATES } from "@arture/templates";
import { cn } from "@arture/ui";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { TemplateThumb } from "@/components/template-thumb";
import { Reel } from "./reel";
import { Caption, Word } from "./scene";

const line = (w: string, c = "bg-fg/15") => (
  <span className={cn("block h-1.5 rounded-full", c)} style={{ width: w }} />
);

// one starting point per format; the art is drawn, so it moves on hover without loading anything
const KINDS: { name: string; line: string; live: boolean; href: string; art: ReactNode }[] = [
  {
    name: "Poster",
    line: "Print, events and sale boards",
    live: true,
    href: "/app?template=form-follows",
    art: (
      <TemplateThumb
        template={getTemplate("form-follows")!}
        className="kind-lift h-full max-w-none ring-1 ring-a-5"
      />
    ),
  },
  {
    name: "Slide deck",
    line: "Pitches and talks, on brand",
    live: false,
    href: "/app",
    art: (
      <div className="relative h-full w-[78%]">
        {[2, 1, 0].map((i) => (
          <span
            key={i}
            className="kind-fan absolute inset-x-0 top-1/2 aspect-video -translate-y-1/2 rounded-[3px] bg-[#1c1a17] p-3 ring-1 ring-a-5"
            style={{ "--i": i } as CSSProperties}
          >
            {i === 0 && (
              <>
                <span className="block font-display text-[#f2ede4] text-lg leading-none">
                  Q3 in review
                </span>
                <span className="mt-2 flex h-8 items-end gap-1">
                  {[40, 65, 50, 90].map((h) => (
                    <span
                      key={h}
                      className="w-2.5 bg-[#f2ede4]/70 last:bg-brand"
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </span>
              </>
            )}
          </span>
        ))}
      </div>
    ),
  },
  {
    name: "Video",
    line: "Reels with captions, sized for every feed",
    live: false,
    href: "/app",
    art: (
      <div className="flex h-full w-[82%] flex-col gap-2 py-3">
        <span className="relative mx-auto aspect-9/16 h-[62%] overflow-hidden rounded-[3px] bg-brand">
          <span className="absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[2px] bg-black/70 px-1.5 text-[9px] text-white">
            Open doors
          </span>
        </span>
        <span className="relative flex h-6 gap-0.5">
          {["bg-brand", "bg-fg/25", "bg-fg/40", "bg-brand/70", "bg-fg/25"].map((c, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed clips
            <span key={i} className={cn("flex-1 rounded-[2px]", c)} />
          ))}
          <span className="kind-playhead absolute -inset-y-1 w-px bg-fg" />
        </span>
      </div>
    ),
  },
  {
    name: "Doc",
    line: "Briefs, notes and wikis with slash commands",
    live: false,
    href: "/app",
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
    name: "Sheet",
    line: "Budgets and plans the agent can read",
    live: false,
    href: "/app",
    art: (
      <div className="kind-lift w-[84%] overflow-hidden rounded-[3px] bg-surface-raised text-[9px] tabular-nums ring-1 ring-border">
        <span className="flex gap-2 border-border border-b px-2 py-1 font-mono text-fg-subtle">
          <span>fx</span>
          <span className="text-fg">=SUM(B2:B5)</span>
        </span>
        {[
          ["Venue", "1,40,000"],
          ["Print", "62,000"],
          ["Travel", "1,05,000"],
          ["Total", "3,07,000"],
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
  {
    name: "PDF",
    line: "Mark up, fill and sign without a printer",
    live: false,
    href: "/app",
    art: (
      <div className="kind-lift relative h-[86%] w-[62%] rounded-[3px] bg-[#fbf9f4] p-4">
        <span className="flex flex-col gap-1.5">
          {line("100%", "bg-[#141210]/15")}
          <span className="relative block">
            {line("90%", "bg-[#141210]/15")}
            <span className="kind-mark absolute -inset-y-1 left-0 rounded-[1px] bg-[#dfe94a]/70 mix-blend-multiply" />
          </span>
          {line("96%", "bg-[#141210]/15")}
          {line("70%", "bg-[#141210]/15")}
        </span>
        <svg
          viewBox="0 0 120 30"
          aria-hidden
          className="kind-sign absolute bottom-4 left-4 w-[60%] text-[#141210]"
        >
          <path
            d="M4 22c10-14 16-16 14-4s8-8 14-6-2 10 6 6 10-10 16-4 6 6 14-2 18-2 30 4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            pathLength={1}
          />
        </svg>
        <span className="absolute right-4 bottom-4 left-4 h-px bg-[#141210]/30" />
      </div>
    ),
  },
];

const LEAD = [
  "form-follows",
  "night-shift",
  "talk-title",
  "new-season-drop",
  "hiring-banner",
  "podcast-episode",
  "version-two",
  "quarterly-review",
];
const ALL = [
  ...LEAD.map((s) => getTemplate(s)!),
  ...TEMPLATES.filter((t) => !LEAD.includes(t.slug)),
];
const half = Math.ceil(ALL.length / 2);

export function BeginScene() {
  return (
    <section id="begin" aria-label="Begin" className="border-border border-t py-28">
      <div className="mx-auto flex max-w-360 flex-wrap items-end justify-between gap-8 px-6 md:px-10">
        <Word text="Begin" />
        <Caption n="06" word="Begin">
          Pick a format and start blank or from a template. The agent works in every one of them.
        </Caption>
      </div>
      <ul className="mx-auto mt-14 grid max-w-360 gap-px border-border border-y bg-border sm:grid-cols-2 md:border-x lg:grid-cols-3">
        {KINDS.map((k) => (
          <li key={k.name} className="bg-bg">
            <Link
              href={k.href}
              className="kind group flex h-full flex-col gap-5 p-6 transition-colors duration-(--duration-base) hover:bg-surface focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 active:bg-surface-active md:p-8"
            >
              <div className="flex h-52 items-center justify-center overflow-hidden rounded-sm bg-canvas">
                {k.art}
              </div>
              <div className="flex items-baseline gap-3">
                <h3 className="font-display text-3xl">{k.name}</h3>
                <span className="font-mono text-2xs text-fg-subtle uppercase tracking-wide">
                  {k.live ? "Live" : "Soon"}
                </span>
                <ArrowUpRight
                  size={18}
                  strokeWidth={1.5}
                  absoluteStrokeWidth
                  className="ml-auto self-center text-fg-subtle transition-[color,rotate] duration-(--duration-base) group-hover:rotate-45 group-hover:text-fg"
                />
              </div>
              <p className="-mt-3 text-fg-muted">{k.line}</p>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-16 grid gap-4">
        <Reel items={ALL.slice(0, half)} />
        <Reel items={ALL.slice(half)} reverse />
      </div>
    </section>
  );
}
