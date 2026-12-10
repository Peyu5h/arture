"use client";

import { cn } from "@arture/ui";
import { ArrowRight } from "lucide-react";
import { motion, useSpring, useTransform } from "motion/react";
import Link from "next/link";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { PenPath, SetSquare, SwatchFan } from "./objects";
import { Poster } from "./poster";
import { usePinned } from "./scene";

type Kind = "serif" | "big" | "chip" | "mono" | "swatch" | "you" | "agent" | "key";
// x/y in vw/vh from centre, r degrees, z parallax depth; m = also shown on phones
const FRAGS: { t: string; k: Kind; x: number; y: number; r: number; z: number; m?: boolean }[] = [
  { t: "Festival of sweets", k: "big", x: -30, y: -29, r: -3, z: 14 },
  { t: "Brand kit", k: "chip", x: -21, y: -15, r: -6, z: 22, m: true },
  { t: "1080 × 1080", k: "mono", x: 4, y: -36, r: 0, z: 8 },
  { t: "Quarterly review", k: "serif", x: 19, y: -27, r: 2, z: 12 },
  { t: "Instrument Serif · 96", k: "mono", x: -41, y: -7, r: 0, z: 6 },
  { t: "#E5482A", k: "swatch", x: -33, y: 11, r: -4, z: 20, m: true },
  { t: "Slide 3 of 12", k: "serif", x: -24, y: 29, r: 3, z: 16 },
  { t: "Auto layout", k: "chip", x: -4, y: 31, r: -2, z: 26 },
  { t: "You", k: "you", x: 27, y: 17, r: 0, z: 30, m: true },
  { t: "Agent", k: "agent", x: -12, y: -26, r: 0, z: 30, m: true },
  { t: "⌘ Z", k: "key", x: 33, y: 1, r: 4, z: 18 },
  { t: "Lisbon launch", k: "big", x: 39, y: -12, r: -2, z: 10 },
  { t: "W 888   H 240", k: "mono", x: 24, y: 31, r: 0, z: 8 },
  { t: "Hiring now", k: "big", x: 41, y: 27, r: -3, z: 12 },
  { t: "Export PDF", k: "chip", x: 21, y: -14, r: 5, z: 24 },
];

function Pointer({ label, agent }: { label: string; agent?: boolean }) {
  return (
    <span className="flex items-start gap-0.5">
      <svg
        viewBox="0 0 16 16"
        aria-hidden
        className={cn("size-4", agent ? "text-brand" : "text-fg")}
      >
        <path d="M2 1.5 13.5 7 8 8.2 5.6 13.6Z" fill="currentColor" stroke="#fff" strokeWidth="1" />
      </svg>
      <span
        className={cn(
          "mt-3 rounded-sm px-1.5 py-0.5 font-medium text-2xs",
          agent ? "bg-brand text-white" : "bg-fg text-bg",
        )}
      >
        {label}
      </span>
    </span>
  );
}

function Frag({ f, i }: { f: (typeof FRAGS)[number]; i: number }) {
  const style = { "--x": f.x, "--y": f.y, "--r": f.r, "--z": f.z, "--i": i } as CSSProperties;
  const body =
    f.k === "you" || f.k === "agent" ? (
      <Pointer label={f.t} agent={f.k === "agent"} />
    ) : f.k === "swatch" ? (
      <span className="flex items-center gap-2 rounded-md border border-border bg-surface-raised py-1.5 pr-2.5 pl-1.5 font-mono text-xs shadow-sm">
        <span className="size-5 rounded-sm bg-brand" />
        {f.t}
      </span>
    ) : f.k === "chip" ? (
      <span className="rounded-md bg-highlight px-3 py-1 font-medium text-base text-highlight-fg">
        {f.t}
      </span>
    ) : f.k === "key" ? (
      <span className="rounded-md border border-border-strong border-b-2 bg-surface-raised px-2.5 py-1 font-mono text-fg-muted text-sm">
        {f.t}
      </span>
    ) : f.k === "mono" ? (
      <span className="font-mono text-fg-subtle text-xs">{f.t}</span>
    ) : (
      <span className={cn("font-display text-fg-muted", f.k === "big" ? "text-5xl" : "text-3xl")}>
        {f.t}
      </span>
    );
  return (
    <div className={cn("frag", !f.m && "max-md:hidden")} style={style}>
      <div className="frag-in" style={style}>
        {body}
      </div>
    </div>
  );
}

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const p = usePinned(ref);
  const c = useTransform(p, [0, 0.55], [0, 1]);
  const mx = useSpring(0, { stiffness: 50, damping: 18 });
  const my = useSpring(0, { stiffness: 50, damping: 18 });
  const [ld, setLd] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setLd(1), 120);
    if (!matchMedia("(pointer: fine)").matches) return () => clearTimeout(t);
    const move = (e: PointerEvent) => {
      mx.set((e.clientX / innerWidth - 0.5) * 2);
      my.set((e.clientY / innerHeight - 0.5) * 2);
    };
    addEventListener("pointermove", move, { passive: true });
    return () => {
      clearTimeout(t);
      removeEventListener("pointermove", move);
    };
  }, [mx, my]);

  return (
    <section id="hero" ref={ref} aria-labelledby="hero-title" className="h-hero relative">
      <motion.div
        data-scene
        style={
          { "--p": p, "--c": c, "--mx": mx, "--my": my, "--ld": ld } as unknown as CSSProperties
        }
        className="sticky top-0 h-svh overflow-hidden"
      >
        <div aria-hidden className="absolute inset-0">
          <span className="guide-v left-1/3" />
          <span className="guide-v right-1/3" style={{ transitionDelay: "0.2s" }} />
          <span className="guide-h top-1/4" style={{ transitionDelay: "0.35s" }} />
          <span className="guide-h bottom-1/4" style={{ transitionDelay: "0.5s" }} />
          <span className="guide-circle" />
          <SwatchFan className="top-20 right-24 w-44 max-md:hidden" r={8} />
          <SetSquare className="bottom-32 left-10 w-48 max-md:hidden" r={-10} z={30} />
          <PenPath className="top-28 left-1/4 w-36 opacity-80 max-lg:hidden" z={10} />
          {FRAGS.map((f, i) => (
            <Frag key={f.t} f={f} i={i} />
          ))}
        </div>

        <div className="hero-head absolute inset-x-0 top-1/2 -translate-y-1/2 px-6 text-center">
          <h1 id="hero-title" className="hero-title font-display">
            The creative suite
            <br />
            <em className="text-brand">that designs with you</em>
          </h1>
        </div>

        <div className="hero-poster absolute top-1/2 left-1/2 w-72 md:w-80">
          <Poster className="sheet" />
        </div>

        <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-360 flex-wrap items-end justify-between gap-6 px-6 pb-10 md:px-10">
          <p className="max-w-md text-pretty font-display text-fg-muted text-xl leading-snug">
            Design posters, slides and social posts on a fast canvas, with an agent that drafts in
            real layers and waits for your approval. Free in preview, no account needed.
          </p>
          <Link
            href="/app"
            className="group inline-flex h-14 items-center gap-2 rounded-xl bg-accent px-6 font-medium text-accent-fg text-lg shadow-ctl-accent transition-colors duration-(--duration-fast) hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
          >
            Start designing
            <ArrowRight
              size={18}
              strokeWidth={1.5}
              absoluteStrokeWidth
              className="transition-transform duration-(--duration-base) group-hover:translate-x-0.5"
            />
          </Link>
        </div>
      </motion.div>
    </section>
  );
}
