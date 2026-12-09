import Link from "next/link";

const MODULES = [
  {
    word: "Design",
    line: "A fast canvas with layers, pages and real typography.",
    status: "Building",
  },
  { word: "Slides", line: "Decks from an outline, one archetype per slide.", status: "Planned" },
  {
    word: "Docs",
    line: "Collaborative writing with inline suggestions you accept.",
    status: "Planned",
  },
  { word: "Sheets", line: "Formulas, charts and analysis in one grid.", status: "Planned" },
  { word: "Video", line: "Cut, caption and export in the browser.", status: "Planned" },
  { word: "Sites", line: "Pages built from the same design system.", status: "Planned" },
] as const;

export default function Home() {
  return (
    <>
      <section className="relative overflow-hidden border-border border-b">
        <div aria-hidden className="dot-grid pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-6 pt-24 pb-28 md:pt-36 md:pb-40">
          <p className="font-mono text-fg-subtle text-xs">00 / Preview</p>
          <h1 className="mt-6 max-w-4xl text-balance font-semibold text-5xl text-fg md:text-6xl">
            Make it here. <br className="hidden md:block" />
            Let the agent <em className="font-display font-normal tracking-normal">help</em>.
          </h1>
          <p className="mt-6 max-w-xl text-pretty text-fg-muted text-lg">
            One suite for design, slides, docs and sheets. The agent proposes edits as layers you
            can see, and nothing changes until you accept.
          </p>
          <div className="mt-10 flex flex-wrap gap-2">
            <Link
              href="/app"
              className="inline-flex h-10 items-center rounded-sm bg-accent px-4 font-medium text-accent-fg text-base transition-colors duration-(--duration-fast) hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
            >
              Start for free
            </Link>
            <a
              href="#modules"
              className="inline-flex h-10 items-center rounded-sm border border-border-strong bg-surface px-4 font-medium text-base text-fg transition-colors duration-(--duration-fast) hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring"
            >
              See what is shipping
            </a>
          </div>
        </div>
      </section>

      <section
        id="modules"
        aria-labelledby="modules-title"
        className="mx-auto max-w-6xl px-6 py-24"
      >
        <h2 id="modules-title" className="font-mono text-fg-subtle text-xs">
          01 / Modules
        </h2>
        <ol className="mt-8 divide-y divide-border border-border border-y">
          {MODULES.map((m, i) => (
            <li
              key={m.word}
              className="group grid grid-cols-[3rem_1fr] items-baseline gap-x-6 gap-y-2 py-6 md:grid-cols-[3rem_16rem_1fr_auto]"
            >
              <span className="font-mono text-fg-subtle text-xs tabular-nums">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="font-display text-5xl leading-none tracking-tight transition-transform duration-(--duration-base) ease-(--ease-out) group-hover:translate-x-1">
                {m.word}.
              </span>
              <span className="col-start-2 text-fg-muted text-base md:col-start-auto">
                {m.line}
              </span>
              <span
                className={
                  m.status === "Building"
                    ? "col-start-2 inline-flex h-5 w-fit items-center gap-1.5 rounded-sm bg-highlight px-1.5 font-medium text-2xs text-highlight-fg md:col-start-auto"
                    : "col-start-2 inline-flex h-5 w-fit items-center rounded-sm bg-surface-active px-1.5 font-medium text-2xs text-fg-muted md:col-start-auto"
                }
              >
                {m.status === "Building" && (
                  <span aria-hidden className="size-1.5 rounded-full bg-selection" />
                )}
                {m.status}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
