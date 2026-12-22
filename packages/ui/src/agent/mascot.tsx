"use client";

import {
  motion,
  type TargetAndTransition,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { useEffect, useRef, useState } from "react";

export type Mood = "idle" | "typing" | "thinking" | "working" | "asking" | "happy" | "sad";

const loop = (duration: number, repeat = Infinity) =>
  ({ duration, repeat, ease: "easeInOut" }) as const;
// off screen the loops stop: a new target replaces a repeating one, an absent target does not
const REST: TargetAndTransition = { y: 0, rotate: 0, scaleY: 1, transition: { duration: 0 } };

// whole body; the canvas sits to the left of the dock, so work leans that way
const BODY: Record<Mood, TargetAndTransition> = {
  // idle bobs a few times then rests; only work keeps it moving, so a waiting dock costs nothing
  idle: { y: [0, -1.4, 0], rotate: 0, scaleY: 1, transition: loop(3.2, 2) },
  typing: {
    y: 0.6,
    rotate: 4,
    scaleY: 0.97,
    transition: { type: "spring", stiffness: 300, damping: 18 },
  },
  thinking: { rotate: [-5, 5, -5], y: [0, -1, 0], scaleY: 1, transition: loop(1.8) },
  working: { y: [0, -2.4, 0], rotate: -7, scaleY: [1, 0.94, 1], transition: loop(0.55) },
  asking: {
    rotate: -11,
    y: [0, -3.5, 0],
    scaleY: 1,
    transition: { duration: 0.45, ease: "easeOut" },
  },
  happy: {
    y: [0, -7, 0, -2, 0],
    rotate: 0,
    scaleY: [1, 1.06, 0.9, 1],
    transition: { duration: 0.7, ease: "easeOut" },
  },
  sad: {
    y: 2,
    rotate: 7,
    scaleY: 0.95,
    transition: { type: "spring", stiffness: 120, damping: 14 },
  },
};

// the beret: tilts, bobs while working, lifts when happy, slips when sad
const TIP: Record<Mood, TargetAndTransition> = {
  idle: { rotate: [-6, -2, -6], y: 0, transition: loop(3.2, 2) },
  typing: { rotate: 2, y: 0, transition: { duration: 0.3 } },
  thinking: { rotate: [-10, 4, -10], y: 0, transition: loop(1.8) },
  working: { rotate: [-12, -4, -12], y: [0, -1, 0], transition: loop(0.55) },
  asking: { rotate: [0, 10, -8, -4], y: 0, transition: { duration: 0.6 } },
  happy: { rotate: [-6, -16, 8, -6], y: [0, -4, 0], transition: { duration: 0.7 } },
  sad: { rotate: 16, y: 1, transition: { duration: 0.5 } },
};

// where the pupils look when the mood decides (units of the 40 box); null follows the pointer
const GAZE: Record<Mood, [number, number] | null> = {
  idle: null,
  typing: [0.4, 1.6],
  thinking: null,
  working: [-1.7, 0.9],
  asking: [0.8, -1.2],
  happy: [0, 0],
  sad: [0, 1.4],
};

// arture's mascot: an ink drop with eyes in a vermilion beret; flat, no glow
export function Mascot({
  mood = "idle",
  size = 24,
  className,
}: {
  mood?: Mood;
  size?: number;
  className?: string;
}) {
  const still = useReducedMotion();
  const ref = useRef<SVGSVGElement>(null);
  const seen = useInView(ref);
  const px = useSpring(useMotionValue(0), { stiffness: 260, damping: 20 });
  const py = useSpring(useMotionValue(0), { stiffness: 260, damping: 20 });
  const [blink, setBlink] = useState(false);
  const [hover, setHover] = useState(false);

  useEffect(() => {
    if (still || !seen) return;
    let t = 0;
    const next = () => {
      t = window.setTimeout(
        () => {
          setBlink(true);
          window.setTimeout(() => setBlink(false), 140);
          next();
        },
        mood === "working" ? 1400 : 2200 + Math.random() * 2600,
      );
    };
    next();
    return () => clearTimeout(t);
  }, [mood, still, seen]);

  useEffect(() => {
    const fixed = GAZE[mood];
    if (fixed || still || !seen) {
      px.set(fixed?.[0] ?? 0);
      py.set(fixed?.[1] ?? 0);
      return;
    }
    if (mood === "thinking") {
      // eyes drift up and across while it thinks
      let a = 0;
      const id = window.setInterval(() => {
        a += 1;
        px.set(a % 2 ? 1.6 : -1.2);
        py.set(-1.3);
      }, 700);
      return () => clearInterval(id);
    }
    const look = (e: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 160);
      px.set((dx / d) * 1.8 * k);
      py.set((dy / d) * 1.6 * k);
    };
    window.addEventListener("pointermove", look);
    return () => window.removeEventListener("pointermove", look);
  }, [mood, still, seen, px, py]);

  const happy = mood === "happy" || hover;
  const lid = blink ? 0.08 : mood === "sad" ? 0.55 : 1;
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
      animate={still ? undefined : { scale: hover ? 1.08 : 1 }}
      transition={{ type: "spring", stiffness: 400, damping: 15 }}
    >
      <motion.g
        style={{ originX: 0.5, originY: 1 }}
        animate={still ? undefined : seen ? BODY[mood] : REST}
      >
        <path
          d="M20 11.2c8.3 0 14.6 6.3 14.6 13.9S28.6 37.2 20 37.2 5.4 32.7 5.4 25.1 11.7 11.2 20 11.2Z"
          fill="var(--fg)"
        />
        <motion.g
          style={{ originX: 0.5, originY: 1 }}
          animate={still ? undefined : seen ? TIP[mood] : REST}
        >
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
        {happy ? (
          <g stroke="var(--bg)" strokeWidth="2.1" strokeLinecap="round" fill="none">
            <path d="M11.6 25.2q2.9-3.4 5.8 0" />
            <path d="M22.6 25.2q2.9-3.4 5.8 0" />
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
              <circle cx="25.5" cy="24.8" r="2.1" fill="var(--fg)" />
            </motion.g>
          </motion.g>
        )}
      </motion.g>
    </motion.svg>
  );
}
