"use client";

import { ChevronRight, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type ReactNode, useState } from "react";
import { cn } from "../cn";
import { Shimmer } from "./shimmer";

export type StepStatus = "active" | "done" | "failed" | "skipped";
export type StepItem = {
  id: string;
  icon: LucideIcon;
  label: string;
  detail?: string;
  status: StepStatus;
  action?: ReactNode;
  details?: string;
  onHover?: (on: boolean) => void;
};

const fold = {
  initial: { height: 0, opacity: 0 },
  animate: { height: "auto", opacity: 1 },
  exit: { height: 0, opacity: 0 },
  transition: { type: "spring", stiffness: 420, damping: 40 },
} as const;

// a small arc for the running step, in the status slot
export function Spinner({ className }: { className?: string }) {
  const still = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 16 16"
      aria-hidden
      className={cn("size-3 shrink-0 text-fg-muted", className)}
      animate={still ? undefined : { rotate: 360 }}
      transition={{ duration: 0.8, ease: "linear", repeat: Infinity }}
    >
      <circle
        cx="8"
        cy="8"
        r="6"
        fill="none"
        stroke="currentColor"
        strokeOpacity=".2"
        strokeWidth="1.75"
      />
      <path
        d="M8 2a6 6 0 0 1 6 6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </motion.svg>
  );
}

// a check that draws itself when a step finishes
export function DrawnCheck({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={cn("size-3 shrink-0", className)}>
      <motion.path
        d="M3.5 8.5l3 3 6-7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.26, ease: "easeOut" }}
      />
    </svg>
  );
}

// the agent's work as a timeline; open while it runs, folded to one line after
export function Steps({
  items,
  active,
  summary,
}: {
  items: StepItem[];
  active: boolean;
  summary: string;
}) {
  const [open, setOpen] = useState<boolean | null>(null);
  const shown = open ?? active;
  const now = items.findLast((i) => i.status === "active") ?? items.at(-1);
  return (
    <div className="text-xs">
      <button
        type="button"
        aria-expanded={shown}
        onClick={() => setOpen(!shown)}
        className="group -mx-1 flex h-6 w-[calc(100%+0.5rem)] items-center gap-1.5 rounded-sm px-1 text-left text-fg-muted hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
      >
        <motion.span
          animate={{ rotate: shown ? 90 : 0 }}
          transition={{ duration: 0.16 }}
          className="grid"
        >
          <ChevronRight size={13} strokeWidth={1.5} />
        </motion.span>
        {active && now ? (
          <Shimmer className="min-w-0 flex-1 truncate font-medium">{now.label}</Shimmer>
        ) : (
          <span className="min-w-0 flex-1 truncate">{summary}</span>
        )}
      </button>
      <AnimatePresence initial={false}>
        {shown && (
          <motion.ol {...fold} className="overflow-hidden">
            <div className="ml-[7px] border-border border-l pt-0.5 pl-1.5">
              {items.map((it, i) => (
                <Row key={it.id} item={it} index={i} />
              ))}
            </div>
          </motion.ol>
        )}
      </AnimatePresence>
    </div>
  );
}

function Row({ item, index }: { item: StepItem; index: number }) {
  const [more, setMore] = useState(false);
  const Icon = item.icon;
  const failed = item.status === "failed";
  return (
    <motion.li
      initial={{ opacity: 0, x: -4 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: Math.min(index, 6) * 0.03, duration: 0.16 }}
      onMouseEnter={() => item.onHover?.(true)}
      onMouseLeave={() => item.onHover?.(false)}
      className="group"
    >
      <div className="flex h-6 items-center gap-2 rounded-sm px-1 hover:bg-surface-hover">
        <Icon
          size={13}
          strokeWidth={1.5}
          className={cn("shrink-0", failed ? "text-danger" : "text-fg-subtle")}
        />
        <button
          type="button"
          aria-expanded={more}
          disabled={!item.details}
          onClick={() => setMore(!more)}
          className="flex min-w-0 flex-1 items-baseline gap-1.5 text-left focus-visible:outline-2 focus-visible:outline-ring"
        >
          {item.status === "active" ? (
            <Shimmer className="shrink-0">{item.label}</Shimmer>
          ) : (
            <span
              className={cn(
                "shrink-0",
                failed
                  ? "text-danger"
                  : item.status === "skipped"
                    ? "text-fg-subtle line-through"
                    : "text-fg",
              )}
            >
              {item.label}
            </span>
          )}
          {item.detail && <span className="truncate text-fg-subtle">{item.detail}</span>}
        </button>
        {item.action && (
          <span className="opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
            {item.action}
          </span>
        )}
        {item.status === "active" && <Spinner />}
        {item.status === "done" && <DrawnCheck className="text-fg-subtle" />}
      </div>
      <AnimatePresence initial={false}>
        {more && item.details && (
          <motion.pre
            {...fold}
            className="mx-1 mb-1 max-h-40 overflow-auto whitespace-pre-wrap rounded-sm bg-surface-hover px-2 py-1.5 font-mono text-[11px] text-fg-muted leading-relaxed"
          >
            {item.details}
          </motion.pre>
        )}
      </AnimatePresence>
    </motion.li>
  );
}
