"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

const ease = [0.16, 1, 0.3, 1] as const;

// a captured screen wipes up and settles into place
export function Reveal({ children }: { children: ReactNode }) {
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
    </motion.div>
  );
}
