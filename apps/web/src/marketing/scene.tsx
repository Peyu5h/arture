"use client";

import { cn } from "@arture/ui";
import { type MotionValue, motion, useMotionValue, useScroll, useSpring } from "motion/react";
import { type CSSProperties, type ReactNode, type RefObject, useRef } from "react";
import { useStill } from "./still";

// scroll progress of a pinned section, spring-smoothed; reduced motion jumps to the end state
export function usePinned(ref: RefObject<HTMLElement | null>) {
  const reduce = useStill();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.0005 });
  const end = useMotionValue(1);
  return reduce ? end : smooth;
}

// tall section with a sticky stage; children read --p (0..1) through landing.css helpers
export function Pinned({
  id,
  className,
  stage,
  label,
  children,
}: {
  id?: string;
  className: string;
  stage?: string;
  label?: string;
  children: ReactNode | ((p: MotionValue<number>) => ReactNode);
}) {
  const ref = useRef<HTMLElement>(null);
  const p = usePinned(ref);
  return (
    <section id={id} ref={ref} aria-label={label} className={cn("relative", className)}>
      <motion.div
        data-scene
        style={{ "--p": p } as unknown as CSSProperties}
        className={cn("sticky top-0 h-svh overflow-hidden", stage)}
      >
        {typeof children === "function" ? children(p) : children}
      </motion.div>
    </section>
  );
}

// giant serif word: letters rise once in view, vermilion full stop lands last.
// the trigger sits on the h2: clipped letters never intersect, so they cannot observe themselves
const ease = [0.16, 1, 0.3, 1] as const;
export function Word({ text, id }: { text: string; id?: string }) {
  return (
    <motion.h2
      id={id}
      aria-label={text}
      className="word font-display"
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, amount: 0.3 }}
    >
      {[...text].map((ch, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: letters of a fixed word
        <span key={i} aria-hidden className="word-letter">
          <motion.span
            className="inline-block"
            variants={{ hidden: { y: "105%" }, shown: { y: "0%" } }}
            transition={{ duration: 0.9, delay: i * 0.045, ease }}
          >
            {ch}
          </motion.span>
        </span>
      ))}
      <motion.span
        aria-hidden
        className="inline-block align-top"
        variants={{
          hidden: { scale: 0, rotate: -90, opacity: 0 },
          shown: { scale: 1, rotate: 0, opacity: 1 },
        }}
        transition={{
          type: "spring",
          stiffness: 420,
          damping: 18,
          delay: text.length * 0.045 + 0.2,
        }}
      >
        <Star />
      </motion.span>
    </motion.h2>
  );
}

// the heading mark: a slim four-point star in vermilion, set high like a footnote
export function Star({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={cn(
        "ml-[0.05em] inline-block size-[0.3em] translate-y-[0.12em] text-brand",
        className,
      )}
    >
      <path
        d="M12 0C12.7 7.6 16.4 11.3 24 12C16.4 12.7 12.7 16.4 12 24C11.3 16.4 7.6 12.7 0 12C7.6 11.3 11.3 7.6 12 0Z"
        fill="currentColor"
      />
    </svg>
  );
}

// "01 / Design" caption plus one or two sentences
export function Caption({
  n,
  word,
  tag,
  children,
  className,
}: {
  n: string;
  word: string;
  tag?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      className={cn("enter max-w-md", className)}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.8 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
    >
      <p className="flex items-center gap-2 font-mono text-highlight-fg text-xs">
        {n} / {word}
        {tag && (
          <span className="rounded-xs border border-border-strong px-1.5 py-px font-mono text-2xs text-fg-muted uppercase tracking-wide">
            {tag}
          </span>
        )}
      </p>
      <p className="mt-3 text-pretty font-display text-2xl text-fg leading-snug">{children}</p>
    </motion.div>
  );
}
