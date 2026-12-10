"use client";

import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion, useSpring } from "motion/react";
import Link from "next/link";
import type { ReactNode } from "react";

const spring = { stiffness: 180, damping: 14, mass: 0.4 };

// leans toward the pointer a third of the way, settles back with a small overshoot
export function Magnetic({ children, pull = 0.3 }: { children: ReactNode; pull?: number }) {
  const still = useReducedMotion();
  const x = useSpring(0, spring);
  const y = useSpring(0, spring);
  if (still) return children;
  return (
    <motion.span
      className="inline-flex"
      style={{ x, y }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - r.left - r.width / 2) * pull);
        y.set((e.clientY - r.top - r.height / 2) * pull);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.span>
  );
}

export function Cta() {
  return (
    <Magnetic>
      <Link
        href="/app"
        className="group inline-flex h-14 items-center gap-2 rounded-sm bg-accent px-6 font-medium text-accent-fg text-lg shadow-ctl-accent transition-colors duration-(--duration-fast) hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
      >
        Start designing
        <ArrowRight
          size={18}
          strokeWidth={1.5}
          absoluteStrokeWidth
          className="transition-transform duration-(--duration-base) group-hover:translate-x-0.5"
        />
      </Link>
    </Magnetic>
  );
}
