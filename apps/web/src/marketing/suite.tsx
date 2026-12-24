import { cn } from "@arture/ui";
import type { ReactNode } from "react";
import { AssistantDemo, FlowDemo } from "./demos-agent";
import { DocDemo } from "./demos-doc";
import { PhotoDemo, VideoDemo } from "./demos-media";
import { Caption, Word } from "./scene";
import { showcase } from "./showcase";

const CELLS: {
  n: string;
  name: string;
  line: string;
  tag: string;
  span: string;
  demo: ReactNode;
}[] = [
  {
    n: "05.1",
    name: "Assistant",
    line: "Ask in plain words. It shows each step and hands you the result to accept.",
    tag: "Agent in preview",
    span: "md:col-span-7",
    demo: <AssistantDemo />,
  },
  {
    n: "05.2",
    name: "Photo",
    line: "Crop, adjust and clean up images without leaving the canvas.",
    tag: "Planned",
    span: "md:col-span-5",
    demo: <PhotoDemo photo={showcase("night-shift")} />,
  },
  {
    n: "05.3",
    name: "Video",
    line: "Trim short reels, caption them automatically, export for every feed.",
    tag: "Planned",
    span: "md:col-span-12",
    demo: (
      <VideoDemo frames={(["night-shift", "talk-title", "form-follows"] as const).map(showcase)} />
    ),
  },
  {
    n: "05.4",
    name: "Docs",
    line: "Briefs and pages with slash commands, tables and your brand type.",
    tag: "Planned",
    span: "md:col-span-5",
    demo: <DocDemo />,
  },
  {
    n: "05.5",
    name: "Flows",
    line: "Chain steps once: a new row becomes a post in three sizes, saved where it belongs.",
    tag: "Planned",
    span: "md:col-span-7",
    demo: <FlowDemo />,
  },
];

const NEXT = ["Slides", "Sheets", "Whiteboard", "Sites"];

// every format as a live tile on a hairline grid, not a row of cards
export function SuiteScene() {
  return (
    <section id="suite" aria-label="Suite" className="mx-auto max-w-360 px-6 py-28 md:px-10">
      <div className="flex flex-wrap items-end justify-between gap-8">
        <Word text="Everything" />
        <Caption n="05" word="Suite" tag="Roadmap">
          One canvas and one agent across every format. Each tile is the interface we are building.
        </Caption>
      </div>
      <div className="mt-14 grid grid-cols-1 gap-px border border-border bg-border md:grid-cols-12">
        {CELLS.map((c) => (
          <article
            key={c.name}
            className={cn("flex min-w-0 flex-col overflow-hidden bg-bg", c.span)}
          >
            <header className="flex items-baseline gap-3 px-5 pt-5">
              <span className="font-mono text-2xs text-fg-subtle">{c.n}</span>
              <h3 className="font-display text-3xl">{c.name}</h3>
              <span className="ml-auto font-mono text-2xs text-fg-subtle uppercase tracking-wide">
                {c.tag}
              </span>
            </header>
            <p className="px-5 pt-1 pb-4 text-fg-muted">{c.line}</p>
            <div className={cn("border-border border-t", c.name === "Video" ? "md:h-72" : "h-80")}>
              {c.demo}
            </div>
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
