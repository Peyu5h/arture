import { cn } from "@arture/ui";
import type { ReactNode } from "react";
import { FlowDemo } from "./demos-agent";
import { DocDemo } from "./demos-doc";
import { PhotoDemo, VideoDemo } from "./demos-media";
import { SlidesDemo } from "./demos-slides";
import { Caption, Word } from "./scene";

const CELLS: {
  name: string;
  line: string;
  soon?: boolean;
  className: string;
  room: string;
  demo: ReactNode;
}[] = [
  {
    name: "Slides",
    line: "Present with your notes and the clock beside you, or take the PowerPoint file.",
    className: "md:col-span-7",
    room: "md:h-100",
    demo: <SlidesDemo />,
  },
  {
    name: "Photos",
    line: "Crop, light, cut out and retouch without leaving the page.",
    className: "md:col-span-5",
    room: "h-84 md:h-100",
    demo: <PhotoDemo />,
  },
  {
    name: "Video",
    line: "Press anything on the picture to change it. Trim, split, caption, add music, export.",
    className: "md:col-span-12",
    room: "md:h-84",
    demo: <VideoDemo />,
  },
  {
    name: "Docs",
    line: "Notes and briefs with slash commands, tables and your brand type.",
    className: "md:col-span-5",
    room: "h-84",
    demo: <DocDemo />,
  },
  {
    name: "Flows",
    line: "Chain steps once: a new row becomes a post in three sizes, saved where it belongs.",
    soon: true,
    className: "md:col-span-7",
    room: "h-84",
    demo: <FlowDemo />,
  },
];

const NEXT = ["Sheets", "Whiteboard", "Sites"];

// every format as a live tile on a hairline grid, not a row of cards
export function SuiteScene() {
  return (
    <section id="suite" aria-label="Suite" className="mx-auto max-w-360 px-6 py-28 md:px-10">
      <div className="flex flex-wrap items-end justify-between gap-8">
        <Word text="Everything" />
        <Caption n="05" word="Suite">
          Take over at any point. Whatever Arture makes opens in a proper editor, and you can start
          there without it.
        </Caption>
      </div>
      <div className="mt-14 grid grid-cols-1 gap-px border border-border bg-border md:grid-cols-12">
        {CELLS.map((c) => (
          <article
            key={c.name}
            className={cn("flex min-w-0 flex-col overflow-hidden bg-bg", c.className)}
          >
            <header className="flex items-baseline gap-3 px-5 pt-5">
              <h3 className="font-display text-3xl">{c.name}</h3>
              {c.soon && (
                <span className="ml-auto font-mono text-2xs text-fg-subtle uppercase tracking-wide">
                  Next
                </span>
              )}
            </header>
            <p className="px-5 pt-1 pb-4 text-fg-muted">{c.line}</p>
            <div className={cn("border-border border-t", c.room)}>{c.demo}</div>
          </article>
        ))}
      </div>
      <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-fg-muted">
        <span className="font-mono text-2xs text-fg-subtle uppercase tracking-wide">
          Also coming
        </span>
        {NEXT.map((n) => (
          <span key={n} className="font-display text-xl text-fg">
            {n}
          </span>
        ))}
      </p>
    </section>
  );
}
