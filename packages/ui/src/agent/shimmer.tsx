"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "../cn";

const SWEEP = `linear-gradient(90deg, var(--fg-subtle) 0%, var(--fg-subtle) 38%, var(--fg) 50%, var(--fg-subtle) 62%, var(--fg-subtle) 100%)`;

// one ink tone sweeping across a status label (design system 8); plain text when inactive
export function Shimmer({
  children,
  active = true,
  className,
}: {
  children: ReactNode;
  active?: boolean;
  className?: string;
}) {
  const still = useReducedMotion();
  if (!active || still)
    return <span className={cn(active && "text-fg-muted", className)}>{children}</span>;
  return (
    <motion.span
      className={cn("bg-clip-text text-transparent", className)}
      style={{ backgroundImage: SWEEP, backgroundSize: "250% 100%" }}
      initial={{ backgroundPosition: "100% 0" }}
      animate={{ backgroundPosition: "-150% 0" }}
      transition={{ duration: 1.7, ease: "linear", repeat: Infinity }}
    >
      {children}
    </motion.span>
  );
}
