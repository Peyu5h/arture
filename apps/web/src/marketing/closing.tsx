"use client";

import { type MotionValue, motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { Cta } from "./magnetic";
import { Star } from "./scene";
import { useStill } from "./still";

const LINES = ["Start with a blank page", "Finish with something you made"];
const WORDS = LINES.flatMap((l, row) => l.split(" ").map((w) => ({ w, row, k: `${row}-${w}` })));

// each word inks in as the heading crosses the viewport
function Ink({ p, i, children }: { p: MotionValue<number>; i: number; children: string }) {
  const n = WORDS.length;
  const still = useStill();
  const opacity = useTransform(p, [i / n, (i + 1) / n], [still ? 1 : 0.12, 1]);
  return <motion.span style={{ opacity }}>{children} </motion.span>;
}

export function Closing() {
  const ref = useRef<HTMLHeadingElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.4"] });
  return (
    <section aria-labelledby="closing-title" className="border-border border-t">
      <div className="mx-auto max-w-360 px-6 py-32 md:px-10">
        <h2
          ref={ref}
          id="closing-title"
          aria-label={`${LINES.join(". ")}.`}
          className="hero-title max-w-5xl font-display"
        >
          {LINES.map((l, row) => (
            <span key={l} aria-hidden className={row ? "block text-fg-muted italic" : "block"}>
              {WORDS.map((x, i) =>
                x.row === row ? (
                  <Ink key={x.k} p={scrollYProgress} i={i}>
                    {x.w}
                  </Ink>
                ) : null,
              )}
              {row === 0 && <Star />}
            </span>
          ))}
        </h2>
        <div className="mt-12 flex flex-wrap items-center gap-6">
          <Cta />
          <p className="max-w-xs text-fg-muted">
            Free in preview. Your work saves on this device, no account needed.
          </p>
        </div>
      </div>
    </section>
  );
}
