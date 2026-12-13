"use client";

import { ListChecks } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "../cn";
import { enter } from "./conversation";
import { Shimmer } from "./shimmer";
import { DrawnCheck } from "./steps";

// steps tick off as edits land; a thin bar shows progress
export function PlanCard({ title, steps, done }: { title: string; steps: string[]; done: number }) {
  const n = Math.min(done, steps.length);
  return (
    <motion.section
      {...enter}
      aria-label="Plan"
      className="rounded-[10px] border border-border bg-surface text-xs"
    >
      <header className="flex items-center gap-2 px-2.5 pt-2">
        <ListChecks size={13} strokeWidth={1.5} className="shrink-0 text-fg-muted" />
        <h3 className="min-w-0 flex-1 truncate font-medium">{title}</h3>
        <span className="text-fg-subtle tabular-nums">
          {n}/{steps.length}
        </span>
      </header>
      <div className="mx-2.5 mt-2 h-0.5 overflow-hidden rounded-full bg-surface-active">
        <motion.div
          className="h-full rounded-full bg-fg"
          initial={false}
          animate={{ width: `${(n / steps.length) * 100}%` }}
          transition={{ type: "spring", stiffness: 200, damping: 30 }}
        />
      </div>
      <ol className="space-y-0.5 px-2.5 py-2">
        {steps.map((s, i) => {
          const ok = i < done;
          const now = i === done;
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: steps are fixed once shown
            <li key={i} className="flex h-5 items-center gap-2">
              <span
                className={cn(
                  "grid size-3.5 shrink-0 place-items-center rounded-full border transition-colors duration-200",
                  ok ? "border-fg bg-fg text-bg" : "border-border-strong",
                )}
              >
                {ok && <DrawnCheck className="size-2.5" />}
              </span>
              {now ? (
                <Shimmer className="truncate">{s}</Shimmer>
              ) : (
                <span
                  className={cn(
                    "truncate",
                    ok ? "text-fg-muted line-through decoration-fg-subtle/40" : "text-fg",
                  )}
                >
                  {s}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </motion.section>
  );
}
