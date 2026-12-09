import { ArrowRight, ArrowUp } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";
import { at } from "./at";
import { MiniCanvas } from "./mini-canvas";
import { Scene } from "./scene";

const STEPS = [
  { n: "01", label: "Describe", a: 0, b: 0.18 },
  { n: "02", label: "Draft in layers", a: 0.18, b: 0.44 },
  { n: "03", label: "Refine", a: 0.44, b: 0.62 },
  { n: "04", label: "Approve edits", a: 0.62, b: 0.84 },
  { n: "05", label: "Every format", a: 0.84, b: 1.01 },
];

export function Hero() {
  return (
    <section className="relative border-border border-b">
      <div aria-hidden className="pointer-events-none absolute inset-0 dot-grid" />
      <div className="relative mx-auto max-w-6xl px-6 pt-20 pb-16 md:pt-28">
        <p className="enter inline-flex h-6 items-center gap-2 rounded-full border border-border bg-surface-raised px-2.5 text-fg-muted text-xs">
          <span className="size-1.5 rounded-full bg-brand" />
          Public preview. The design canvas is live.
        </p>
        <h1 className="mt-6 max-w-4xl text-balance font-semibold text-5xl md:text-6xl">
          One canvas. An agent that{" "}
          <em className="font-display font-normal text-brand tracking-normal">shows its work</em>.
        </h1>
        <p
          className="enter mt-6 max-w-xl text-pretty text-fg-muted text-lg"
          style={{ "--i": 1 } as CSSProperties}
        >
          Arture starts with a fast design canvas that saves on your device as you work. The agent
          proposes edits as layers you review, and nothing changes until you accept.
        </p>
        <form
          action="/app"
          className="enter mt-10 flex max-w-xl items-center gap-2 rounded-lg border border-border-strong bg-surface-raised p-1.5 pl-4 shadow-ctl transition-[border-color,box-shadow] duration-(--duration-fast) focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20"
          style={{ "--i": 2 } as CSSProperties}
        >
          <label htmlFor="hero-prompt" className="sr-only">
            Describe what to make
          </label>
          <input
            id="hero-prompt"
            name="prompt"
            placeholder="Describe what to make"
            className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-fg-subtle"
          />
          <button
            type="submit"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-accent px-3.5 font-medium text-accent-fg text-sm shadow-ctl-accent transition-colors duration-(--duration-fast) hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
          >
            Start for free <ArrowUp size={14} strokeWidth={1.5} absoluteStrokeWidth />
          </button>
        </form>
        <Link
          href="/app"
          className="enter mt-4 inline-flex items-center gap-1 rounded-sm text-fg-muted text-sm transition-colors duration-(--duration-fast) hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
          style={{ "--i": 3 } as CSSProperties}
        >
          or open a blank canvas <ArrowRight size={14} strokeWidth={1.5} absoluteStrokeWidth />
        </Link>
      </div>
    </section>
  );
}

export function Demo() {
  return (
    <Scene aria-label="How a design comes together" className="scene-3 relative">
      <div className="sticky top-0 flex min-h-dvh flex-col justify-center gap-5 px-6 py-10 max-md:static">
        <ol className="demo-frame grid grid-cols-5 gap-3">
          {STEPS.map((s) => (
            <li key={s.n} style={at(s.a, 0.02, s.b)} className="window caption text-xs">
              <span className="block h-px bg-border">
                <span className="bar block h-px bg-fg" />
              </span>
              <span className="mt-2 block font-mono text-fg-subtle">{s.n}</span>
              <span className="hidden font-medium sm:block">{s.label}</span>
            </li>
          ))}
        </ol>
        <div className="demo-frame">
          <MiniCanvas />
          <p className="mt-3 text-fg-subtle text-xs">
            A preview of the agent flow. The canvas, layers, undo and local saving work today; the
            agent is being built in the open.
          </p>
        </div>
      </div>
    </Scene>
  );
}
