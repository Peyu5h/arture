"use client";

import { DrawnCheck, Mascot, Shimmer, Spinner } from "@arture/ui/agent";
import { useLenis } from "lenis/react";
import { ArrowRight } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useIsPresent,
  useMotionValueEvent,
  useScroll,
  type Variants,
} from "motion/react";
import Link from "next/link";
import { type CSSProperties, useCallback, useRef, useState } from "react";
import { Pointer } from "../pointer";
import { Caption, Word } from "../scene";
import { useScript } from "../script";
import type { Flow, Show, Status } from "./flow";
import { invite } from "./invite";
import { photo } from "./photo";
import { slides } from "./slides";
import { video } from "./video";

const FLOWS: Flow[] = [invite, slides, video, photo];
const finished = (f: Flow): Status => ({ step: f.steps.length, mood: "happy", say: f.done });

const HABITS = [
  ["Asks first", "Names, dates, places and prices come from you. It never makes them up."],
  ["Uses the real tools", "Photos, cutouts, fonts, charts and cuts, the same ones you have."],
  ["Looks at its work", "It takes a picture of the page, finds what is off and moves it."],
  ["Easy to take back", "A whole answer is one undo, and every layer stays yours to edit."],
];

// the next one comes from where you are scrolling to
const slide: Variants = {
  from: (way: number) => ({ opacity: 0, y: way * 90, scale: 0.96 }),
  here: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } },
  gone: (way: number) => ({
    opacity: 0,
    y: way * -60,
    scale: 1.03,
    transition: { duration: 0.2, ease: "easeIn" },
  }),
};

function Room({ flow, way, show }: { flow: Flow; way: number; show: Show }) {
  // on its way out it has nothing more to say
  const here = useIsPresent();
  const says = useRef(here);
  says.current = here;
  const root = useScript(
    async (s) => {
      const tell: Show = (v) => says.current && show(v);
      await flow.play(s, tell);
      tell(finished(flow));
    },
    { speed: 2, once: true },
  );
  return (
    <motion.div
      ref={root}
      custom={way}
      variants={slide}
      initial="from"
      animate="here"
      exit="gone"
      className="flow-art"
    >
      <flow.Art />
      <span data-s="agent" className="studio-cursor" style={{ opacity: 0 }}>
        <Pointer label="Arture" agent />
      </span>
      <span data-s="you" className="studio-cursor" style={{ opacity: 0 }}>
        <Pointer label="You" />
      </span>
    </motion.div>
  );
}

// stays in place while the page scrolls on, and every stretch of the way opens another kind of work
export function AgentsScene() {
  const pin = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLUListElement>(null);
  const lenis = useLenis();
  const [[at, way], setAt] = useState([0, 1]);
  const flow = FLOWS[at]!;
  const [status, setStatus] = useState<Status>(() => finished(invite));
  const show = useCallback((v: Partial<Status>) => setStatus((was) => ({ ...was, ...v })), []);
  const { scrollYProgress } = useScroll({ target: pin, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (p) => {
    const next = Math.min(FLOWS.length - 1, Math.floor(p * FLOWS.length));
    if (next === at) return;
    setAt([next, Math.sign(next - at)]);
    setStatus(finished(FLOWS[next]!));
    const tab = tabs.current?.children[next] as HTMLElement | undefined;
    tabs.current?.scrollTo({ left: (tab?.offsetLeft ?? 0) - 24, behavior: "smooth" });
  });
  const go = (i: number) => {
    const el = pin.current;
    if (!el) return;
    const way = el.offsetHeight - window.innerHeight;
    const top = window.scrollY + el.getBoundingClientRect().top + (way * (i + 0.4)) / FLOWS.length;
    if (lenis) lenis.scrollTo(top, { duration: 0.9 });
    else window.scrollTo({ top });
  };
  const busy = ["working", "looking", "thinking", "typing"].includes(status.mood);

  return (
    <section id="agents" aria-label="Agents" className="border-border border-t pt-28 pb-24">
      <div className="mx-auto flex max-w-360 flex-wrap items-end justify-between gap-8 px-6 md:px-10">
        <Word text="Agents" />
        <Caption n="02" word="Agents">
          One agent for every kind of file. It asks for what it needs, works where you can see it,
          then looks at the result and fixes what is off.
        </Caption>
      </div>
      <div ref={pin} className="flow-pin" style={{ "--n": FLOWS.length } as CSSProperties}>
        <motion.div className="flow-held" style={{ "--p": scrollYProgress } as CSSProperties}>
          <div className="flow">
            <ul ref={tabs} className="flow-tabs">
              {FLOWS.map((f, i) => {
                const on = f === flow;
                return (
                  <li
                    key={f.id}
                    data-on={on || undefined}
                    className="flow-tab"
                    style={{ "--i": i } as CSSProperties}
                  >
                    <button
                      type="button"
                      aria-pressed={on}
                      className="flow-tab-button"
                      onClick={() => go(i)}
                    >
                      <f.Icon
                        size={16}
                        strokeWidth={1.5}
                        absoluteStrokeWidth
                        className="shrink-0"
                      />
                      {f.name}
                    </button>
                    <div className="flow-more" inert={!on}>
                      <div className="min-h-0 overflow-hidden">
                        <p className="px-4 text-fg-muted text-sm">“{f.ask}”</p>
                        <ol className="space-y-2.5 px-4 pt-4 pb-5 text-sm">
                          {f.steps.map((step, i) => (
                            <li key={step} className="flex items-center gap-2.5">
                              {status.step > i ? (
                                <DrawnCheck className="size-3.5 shrink-0 text-success" />
                              ) : status.step === i ? (
                                <Spinner className="size-3.5 shrink-0 text-fg" />
                              ) : (
                                <span className="size-3.5 shrink-0 rounded-full border border-border-strong" />
                              )}
                              <span className={status.step >= i ? "text-fg" : "text-fg-subtle"}>
                                {step}
                              </span>
                            </li>
                          ))}
                        </ol>
                        <Link
                          href={`/app?${new URLSearchParams({ make: f.make, prompt: f.ask })}`}
                          className="mb-5 ml-4 inline-flex items-center gap-1.5 border-border-strong border-b pb-0.5 text-fg text-sm transition-colors duration-(--duration-fast) hover:border-fg focus-visible:outline-2 focus-visible:outline-ring"
                        >
                          Try this one
                          <ArrowRight size={14} strokeWidth={1.5} absoluteStrokeWidth />
                        </Link>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div ref={stage} role="img" aria-label={flow.alt} className="flow-stage">
              <header className="flex items-center gap-3 border-border border-b px-4 py-3 md:px-5">
                <Mascot
                  mood={status.mood}
                  watch={() => stage.current?.querySelector('[data-s="agent"]')}
                  size={44}
                  className="shrink-0"
                />
                <div className="min-w-0">
                  <p className="truncate text-fg-muted text-xs lg:hidden">“{flow.ask}”</p>
                  <p className="font-display text-xl leading-none max-lg:hidden">Arture</p>
                  <Shimmer active={busy} className="mt-1 block truncate text-sm">
                    {status.say}
                  </Shimmer>
                </div>
              </header>
              <div className="flow-view">
                <AnimatePresence mode="wait" initial={false} custom={way}>
                  <Room key={flow.id} flow={flow} way={way} show={show} />
                </AnimatePresence>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
      <dl className="mx-auto mt-6 grid max-w-360 gap-x-10 gap-y-7 px-6 sm:grid-cols-2 md:px-10 lg:grid-cols-4">
        {HABITS.map(([name, text]) => (
          <div key={name} className="border-border border-t pt-4">
            <dt className="font-medium text-fg text-sm">{name}</dt>
            <dd className="mt-1.5 text-pretty text-fg-muted text-sm leading-relaxed">{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
