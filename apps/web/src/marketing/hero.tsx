"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { Board } from "./board";
import { Cta } from "./magnetic";

const ease = [0.16, 1, 0.3, 1] as const;
const LINES = [
  { words: ["The", "creative", "suite"], em: false },
  { words: ["that", "designs", "with", "you"], em: true },
];

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const lift = useTransform(scrollYProgress, [0, 1], [0, still ? 0 : -80]);
  const grow = useTransform(scrollYProgress, [0, 0.45], [still ? 1 : 0.94, 1]);
  let n = 0;

  return (
    <section
      id="hero"
      ref={ref}
      aria-labelledby="hero-title"
      className="relative pt-28 pb-24 md:pt-32"
    >
      <motion.div style={{ y: lift }} className="mx-auto max-w-360 px-6 text-center md:px-10">
        <h1 id="hero-title" className="hero-title text-balance font-display">
          {LINES.map((l) => (
            <span key={l.words[0]} className={l.em ? "block text-brand italic" : "block"}>
              {l.words.map((w) => {
                const i = n++;
                return (
                  <span
                    key={w}
                    className="word-letter -mb-[0.1em] mr-[0.22em] pb-[0.22em] last:mr-0"
                  >
                    <motion.span
                      className="inline-block"
                      initial={still ? false : { y: "110%" }}
                      animate={{ y: "0%" }}
                      transition={{ duration: 1, delay: 0.1 + i * 0.07, ease }}
                    >
                      {w}
                    </motion.span>
                  </span>
                );
              })}
            </span>
          ))}
        </h1>
        <motion.div
          initial={still ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.75, ease }}
          className="mt-8 flex flex-col items-center gap-7"
        >
          <p className="max-w-xl text-pretty text-fg-muted text-lg leading-relaxed">
            Brief it once. Arture's agent drafts the poster, the deck, the note and the reel in
            real, editable layers, and waits for your yes.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Cta />
            <a
              href="#agents"
              className="inline-flex h-14 items-center rounded-sm px-5 text-fg-muted text-lg ring-1 ring-border-strong transition-colors duration-(--duration-fast) hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
            >
              Meet the agents
            </a>
          </div>
        </motion.div>
      </motion.div>

      <motion.div
        initial={still ? false : { opacity: 0, y: 60 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.2, delay: 0.95, ease }}
        className="mx-auto mt-14 max-w-310 px-4 md:px-10"
      >
        <motion.div style={{ scale: grow }}>
          <Board />
        </motion.div>
        <p className="mt-5 text-center font-mono text-2xs text-fg-subtle">
          Design is live today. Slides, docs, sheets and video are on the way.
        </p>
      </motion.div>
    </section>
  );
}
