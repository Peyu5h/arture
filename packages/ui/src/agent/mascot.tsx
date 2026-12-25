"use client";

import {
  type MotionValue,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { type RefObject, useEffect, useRef, useState } from "react";
import { HeldThing, Lens } from "./mascot-held";
import { BODY, GAZE, type Held, type Mood, REST, TIP } from "./mascot-moods";

export type { Held, Mood };

const NAP = 60_000;
const FOLLOWS: Mood[] = ["idle", "working", "looking"];

function useBlink(on: boolean, quick: boolean) {
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    if (!on) return;
    let t = 0;
    const next = () => {
      t = window.setTimeout(
        () => {
          setBlink(true);
          window.setTimeout(() => setBlink(false), 140);
          next();
        },
        quick ? 1400 : 2200 + Math.random() * 2600,
      );
    };
    next();
    return () => clearTimeout(t);
  }, [on, quick]);
  return blink;
}

// left alone with nothing to do it nods off, and wakes when the pointer moves
function useNap(on: boolean) {
  const [asleep, setAsleep] = useState(false);
  useEffect(() => {
    if (!on) return setAsleep(false);
    let t = window.setTimeout(() => setAsleep(true), NAP);
    let last = 0;
    const wake = () => {
      const now = performance.now();
      if (now - last < 500) return;
      last = now;
      setAsleep(false);
      clearTimeout(t);
      t = window.setTimeout(() => setAsleep(true), NAP);
    };
    window.addEventListener("pointermove", wake);
    return () => {
      clearTimeout(t);
      window.removeEventListener("pointermove", wake);
    };
  }, [on]);
  return asleep;
}

function useGaze(
  ref: RefObject<SVGSVGElement | null>,
  mood: Mood,
  on: boolean,
  watch: (() => Element | null | undefined) | undefined,
): [MotionValue<number>, MotionValue<number>] {
  const px = useSpring(useMotionValue(0), { stiffness: 260, damping: 20 });
  const py = useSpring(useMotionValue(0), { stiffness: 260, damping: 20 });
  const target = useRef(watch);
  target.current = watch;
  const watching = !!watch;
  useEffect(() => {
    const at = (x: number, y: number) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      const [dx, dy] = [x - (r.left + r.width / 2), y - (r.top + r.height / 2)];
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 160);
      px.set((dx / d) * 1.8 * k);
      py.set((dy / d) * 1.6 * k);
    };
    if (on && watching && FOLLOWS.includes(mood)) {
      const id = window.setInterval(() => {
        const r = target.current?.()?.getBoundingClientRect();
        if (r) at(r.left, r.top);
      }, 90);
      return () => clearInterval(id);
    }
    const fixed = GAZE[mood];
    if (fixed || !on) {
      px.set(fixed?.[0] ?? 0);
      py.set(fixed?.[1] ?? 0);
      return;
    }
    if (mood === "thinking" || mood === "looking") {
      // eyes drift up and across while it thinks, along the page while it reads
      let a = 0;
      const id = window.setInterval(() => {
        a += 1;
        px.set(a % 2 ? 1.6 : -1.2);
        py.set(mood === "thinking" ? -1.3 : 0.7);
      }, 700);
      return () => clearInterval(id);
    }
    const look = (e: PointerEvent) => at(e.clientX, e.clientY);
    window.addEventListener("pointermove", look);
    return () => window.removeEventListener("pointermove", look);
  }, [ref, mood, on, watching, px, py]);
  return [px, py];
}

// arture's mascot: an ink drop with eyes in a vermilion beret; flat, no glow. held is what it
// works with, watch the thing its eyes stay on
export function Mascot({
  mood: told = "idle",
  size = 24,
  held,
  watch,
  className,
}: {
  mood?: Mood;
  size?: number;
  held?: Held | undefined;
  watch?: (() => Element | null | undefined) | undefined;
  className?: string;
}) {
  const still = useReducedMotion();
  const ref = useRef<SVGSVGElement>(null);
  const seen = useInView(ref);
  const on = seen && !still;
  const [hover, setHover] = useState(false);
  const [poked, setPoked] = useState(false);
  const asleep = useNap(on && told === "idle" && !watch);
  const mood = poked ? "happy" : asleep && !hover ? "asleep" : told;
  const blink = useBlink(on, mood === "working");
  const [px, py] = useGaze(ref, mood, on, watch);

  useEffect(() => {
    if (!poked) return;
    const t = setTimeout(() => setPoked(false), 900);
    return () => clearTimeout(t);
  }, [poked]);

  const smiles = mood === "happy" || hover;
  const shut = mood === "asleep";
  const lid = blink ? 0.08 : mood === "sad" ? 0.55 : 1;
  const [body, tip] = still
    ? [undefined, undefined]
    : seen
      ? [BODY[mood], TIP[mood]]
      : [REST, REST];
  return (
    <motion.svg
      ref={ref}
      viewBox="0 0 40 40"
      width={size}
      height={size}
      aria-hidden
      className={className}
      style={{ overflow: "visible" }}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      onPointerDown={() => setPoked(true)}
      animate={still ? undefined : { scale: hover ? 1.08 : 1 }}
      transition={{ type: "spring", stiffness: 400, damping: 15 }}
    >
      <motion.g style={{ originX: 0.5, originY: 1 }} animate={body}>
        <path
          d="M20 11.2c8.3 0 14.6 6.3 14.6 13.9S28.6 37.2 20 37.2 5.4 32.7 5.4 25.1 11.7 11.2 20 11.2Z"
          fill="var(--fg)"
        />
        <motion.g style={{ originX: 0.5, originY: 1 }} animate={tip}>
          <path
            d="M9.6 13.4c0-3.9 4.9-6.6 11-6.6s11 2.5 11 5.6c0 1.5-1.5 2.4-3.4 2.4H12.4c-1.8 0-2.8-.5-2.8-1.4Z"
            fill="var(--accent)"
          />
          <path
            d="M20.6 6.9c0-1.5.6-2.5 1.7-2.9"
            stroke="var(--accent)"
            strokeWidth="1.6"
            strokeLinecap="round"
            fill="none"
          />
        </motion.g>
        {smiles || shut ? (
          <g stroke="var(--bg)" strokeWidth="2.1" strokeLinecap="round" fill="none">
            <path d={smiles ? "M11.6 25.2q2.9-3.4 5.8 0" : "M11.6 24.6q2.9 2.6 5.8 0"} />
            <path d={smiles ? "M22.6 25.2q2.9-3.4 5.8 0" : "M22.6 24.6q2.9 2.6 5.8 0"} />
          </g>
        ) : (
          <motion.g
            style={{ originY: 0.5 }}
            animate={{ scaleY: lid }}
            transition={{ duration: blink ? 0.06 : 0.18 }}
          >
            <ellipse cx="14.5" cy="24.5" rx="3.9" ry="4.6" fill="var(--bg)" />
            <ellipse cx="25.5" cy="24.5" rx="3.9" ry="4.6" fill="var(--bg)" />
            <motion.g style={{ x: px, y: py }}>
              <circle cx="14.5" cy="24.8" r="2.1" fill="var(--fg)" />
              {/* larger behind the lens */}
              <circle cx="25.5" cy="24.8" r={mood === "looking" ? 2.7 : 2.1} fill="var(--fg)" />
            </motion.g>
          </motion.g>
        )}
        {mood === "looking" && <Lens />}
      </motion.g>
      {held && mood === "working" && <HeldThing held={held} move={on} />}
    </motion.svg>
  );
}
