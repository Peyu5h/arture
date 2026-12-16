"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { Pointer } from "./pointer";

const ease = [0.16, 1, 0.3, 1] as const;

// a captured screen wipes up and settles, then a cursor glides to the thing it shows
export function Reveal({ children, to }: { children: ReactNode; to?: [number, number] }) {
  const still = useReducedMotion();
  return (
    <motion.div
      className="relative w-full"
      initial={still ? false : "hidden"}
      whileInView="shown"
      viewport={{ once: true, amount: 0.4 }}
    >
      <motion.div
        className="overflow-hidden"
        variants={{
          hidden: { clipPath: "inset(100% 0 0 0)" },
          shown: { clipPath: "inset(0% 0 0 0)" },
        }}
        transition={{ duration: 1.1, ease }}
      >
        <motion.div
          variants={{ hidden: { scale: 1.08 }, shown: { scale: 1 } }}
          transition={{ duration: 1.6, ease }}
        >
          {children}
        </motion.div>
      </motion.div>
      {to && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute"
          style={{ left: `${to[0]}%`, top: `${to[1]}%` }}
          variants={{ hidden: { x: 90, y: 60, opacity: 0 }, shown: { x: 0, y: 0, opacity: 1 } }}
          transition={{ duration: 1.2, delay: 0.9, ease: [0.65, 0, 0.35, 1] }}
        >
          <Pointer label="You" />
        </motion.span>
      )}
    </motion.div>
  );
}
