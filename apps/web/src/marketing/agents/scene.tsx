"use client";

import { Mascot, Shimmer } from "@arture/ui/agent";
import { useLenis } from "lenis/react";
import {
  AnimatePresence,
  motion,
  useIsPresent,
  useMotionValueEvent,
  useScroll,
  type Variants,
} from "motion/react";
import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { Pointer } from "../pointer";
import { Caption, Word } from "../scene";
import { useScript } from "../script";
import { useStill } from "../still";
import type { Flow, Show, Status } from "./flow";
import { invite } from "./invite";
import { photo } from "./photo";
import { slides } from "./slides";
import { video } from "./video";

const FLOWS: Flow[] = [invite, photo, slides, video];
const finished = (f: Flow): Status => ({ step: f.steps.length, mood: "happy", say: f.done });
const begun = (f: Flow): Status => ({ step: 0, mood: "looking", say: f.steps[0]! });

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

// a ring that turns while its step is worked on, then closes and draws its tick
function Mark({ state }: { state: "next" | "now" | "done" }) {
  return (
    <svg viewBox="0 0 16 16" data-state={state} aria-hidden className="flow-mark">
      <circle cx="8" cy="8" r="6.5" className="flow-mark-ring" />
      <circle cx="8" cy="8" r="6.5" pathLength="1" className="flow-mark-arc" />
      <path d="M5.2 8.3 7.2 10.3 10.9 6" pathLength="1" className="flow-mark-tick" />
    </svg>
  );
}

function Room({ flow, way, show }: { flow: Flow; way: number; show: Show }) {
  // on its way out it has nothing more to say
  const here = useIsPresent();
  const says = useRef(here);
  says.current = here;
  const root = useScript(
    async (s) => {
      const tell: Show = (v) => says.current && show(v);
      void s
        .wait(0.1)
        .then(() => s.root.removeAttribute("data-fresh"))
        .catch(() => {});
      await flow.play(s, tell);
      tell(finished(flow));
    },
    { speed: flow.speed, once: true },
  );
  return (
    <motion.div
      ref={root}
      custom={way}
      variants={slide}
      initial="from"
      animate="here"
      exit="gone"
      data-fresh=""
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
  const still = useStill();
  const [[at, way], setAt] = useState([0, 1]);
  const flow = FLOWS[at]!;
  const [status, setStatus] = useState<Status>(() => finished(invite));
  const show = useCallback((v: Partial<Status>) => setStatus((was) => ({ ...was, ...v })), []);
  const { scrollYProgress } = useScroll({ target: pin, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (p) => {
    const next = Math.min(FLOWS.length - 1, Math.floor(p * FLOWS.length));
    if (next === at) return;
    setAt([next, Math.sign(next - at)]);
    setStatus((still ? finished : begun)(FLOWS[next]!));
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
  // a finished one rests a moment, then the page rolls on to the next. scrolling puts that off, and
  // so does reaching for the list
  const onward = useRef(() => {});
  onward.current = () => go(at + 1);
  const rolls = !still && status.step === flow.steps.length && at < FLOWS.length - 1;
  useEffect(() => {
    if (!rolls) return;
    let timer = 0;
    const rest = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        const p = scrollYProgress.get();
        if (p <= 0 || p >= 1) return;
        if (tabs.current?.matches(":hover, :has(:focus-visible)")) rest();
        else onward.current();
      }, 2200);
    };
    rest();
    const off = scrollYProgress.on("change", rest);
    return () => {
      off();
      clearTimeout(timer);
    };
  }, [rolls, scrollYProgress]);
  const busy = ["working", "looking", "thinking", "typing"].includes(status.mood);

  return (
    <section id="agents" aria-label="Agents" className="border-border border-t pt-28 pb-24">
      <div className="mx-auto flex max-w-360 flex-wrap items-end justify-between gap-8 px-6 md:px-10">
        <Word text="Agents" />
        <Caption n="02" word="Agents">
          One agent for every kind of file. It works where you can see it, then checks the result.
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
                              <Mark
                                state={
                                  status.step > i ? "done" : status.step === i ? "now" : "next"
                                }
                              />
                              <span className={status.step >= i ? "text-fg" : "text-fg-subtle"}>
                                {step}
                              </span>
                            </li>
                          ))}
                        </ol>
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
    </section>
  );
}
