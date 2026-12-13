"use client";

import { motion, useReducedMotion } from "motion/react";

export type Mood = "idle" | "thinking" | "working" | "asking" | "happy" | "sad";

// where the eyes look (px in a 40 box): the canvas is to the left of the dock
const LOOK: Record<Mood, [number, number]> = {
  idle: [0, 0],
  thinking: [2.5, -2.5],
  working: [-3, 1.5],
  asking: [1, -1],
  happy: [0, 0],
  sad: [0, 2],
};

// arture's mascot: an ink drop with a vermilion brush tip; monochrome, no glow
export function Mascot({ mood, size = 24 }: { mood: Mood; size?: number }) {
  const still = useReducedMotion();
  const [lx, ly] = LOOK[mood];
  const forever = (duration: number) =>
    ({ duration, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }) as const;
  return (
    <motion.svg
      viewBox="0 0 40 40"
      width={size}
      height={size}
      aria-hidden
      className="shrink-0 overflow-visible"
      animate={{ rotate: mood === "asking" ? -9 : mood === "sad" ? 4 : 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 16 }}
    >
      <motion.g
        animate={still ? undefined : { y: mood === "working" ? [0, -1.6, 0] : 0 }}
        transition={mood === "working" ? forever(0.7) : { duration: 0.3 }}
      >
        {/* brush tip */}
        <motion.path
          d="M20 3.5c2.6 2.4 4 4.6 4 6.6a4 4 0 0 1-8 0c0-2 1.4-4.2 4-6.6Z"
          fill="var(--accent)"
          style={{ originX: "20px", originY: "12px" }}
          animate={
            still
              ? undefined
              : {
                  rotate:
                    mood === "thinking" ? [-8, 8, -8] : mood === "happy" ? [0, -14, 10, 0] : 0,
                }
          }
          transition={mood === "thinking" ? forever(2.4) : { duration: 0.5 }}
        />
        {/* body */}
        <path
          d="M20 11c8 0 14.5 6.2 14.5 14S28.6 37 20 37 5.5 32.8 5.5 25 12 11 20 11Z"
          fill="var(--fg)"
        />
        <motion.g
          animate={{ x: still ? 0 : lx, y: ly }}
          transition={{ type: "spring", stiffness: 180, damping: 14 }}
        >
          <motion.g
            animate={still ? undefined : mood === "thinking" ? { x: [-1.5, 1.5, -1.5] } : { x: 0 }}
            transition={mood === "thinking" ? forever(2.4) : { duration: 0.3 }}
          >
            {mood === "happy" ? (
              <g stroke="var(--bg)" strokeWidth="2" strokeLinecap="round" fill="none">
                <path d="M12.5 25.5q2.5-3 5 0" />
                <path d="M22.5 25.5q2.5-3 5 0" />
              </g>
            ) : (
              <motion.g
                style={{ originY: "25px" }}
                animate={
                  still
                    ? { scaleY: mood === "sad" ? 0.35 : 1 }
                    : mood === "sad"
                      ? { scaleY: 0.35 }
                      : { scaleY: [1, 1, 0.1, 1] }
                }
                transition={
                  mood === "sad" || still
                    ? { duration: 0.3 }
                    : {
                        duration: 0.32,
                        times: [0, 0.4, 0.6, 1],
                        repeat: Number.POSITIVE_INFINITY,
                        repeatDelay: mood === "working" ? 1.6 : 3.4,
                      }
                }
              >
                <rect x="13" y="21" width="4" height="8" rx="2" fill="var(--bg)" />
                <rect x="23" y="21" width="4" height="8" rx="2" fill="var(--bg)" />
              </motion.g>
            )}
          </motion.g>
        </motion.g>
      </motion.g>
    </motion.svg>
  );
}
