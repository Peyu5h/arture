"use client";

import { ChevronDown, CircleSlash, PenLine, TriangleAlert, Zap } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useEffect, useState } from "react";
import { cn } from "../cn";
import { enter } from "./conversation";
import { DrawnCheck, Spinner } from "./marks";
import { Shimmer } from "./shimmer";

export type RunPhase = {
  label: string;
  // paused: the user has to answer something first
  state: "done" | "active" | "paused" | "next";
  // what is happening right now, under the active step
  doing?: string;
  media?: ReactNode;
  onHover?: (on: boolean) => void;
};

const clock = (s: number) => (s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`);

export function Elapsed({ since }: { since: number }) {
  const [now, setNow] = useState(since);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return clock(Math.max(0, Math.round((now - since) / 1000)));
}
export const took = (ms: number) => clock(Math.max(1, Math.round(ms / 1000)));

function Node({ state }: { state: RunPhase["state"] }) {
  if (state === "active") return <Spinner className="size-4" />;
  return (
    <span
      className={cn(
        "grid size-4 shrink-0 place-items-center rounded-full transition-colors duration-(--duration-slow)",
        state === "done" ? "bg-fg text-bg" : "border border-border-control",
      )}
    >
      {state === "done" && <DrawnCheck className="size-2.5" />}
      {state === "paused" && <span className="size-1.5 rounded-full bg-fg" />}
    </span>
  );
}

export function Stepper({ phases }: { phases: RunPhase[] }) {
  return (
    <ol>
      {phases.map((p, i) => (
        <motion.li
          // biome-ignore lint/suspicious/noArrayIndexKey: steps only ever append
          key={i}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: Math.min(i, 5) * 0.04, duration: 0.2 }}
          onMouseEnter={() => p.onHover?.(true)}
          onMouseLeave={() => p.onHover?.(false)}
          aria-current={p.state === "active" ? "step" : undefined}
          className="flex gap-2.5"
        >
          <div className="flex flex-col items-center gap-1 pt-0.5">
            <Node state={p.state} />
            {i < phases.length - 1 && (
              <span
                className={cn(
                  "w-px flex-1 transition-colors duration-(--duration-slower)",
                  p.state === "done" ? "bg-fg-subtle" : "bg-border-strong",
                )}
              />
            )}
          </div>
          <div className={cn("min-w-0 flex-1", i < phases.length - 1 && "pb-3")}>
            <p
              className={cn(
                "line-clamp-2 text-sm transition-colors duration-(--duration-slow)",
                p.state === "active" || p.state === "paused" ? "text-fg" : "text-fg-muted",
              )}
            >
              {p.label}
            </p>
            <AnimatePresence initial={false}>
              {p.doing && (
                <motion.p {...fold} className="overflow-hidden text-xs">
                  <Shimmer className="block truncate pt-0.5">{p.doing}</Shimmer>
                </motion.p>
              )}
            </AnimatePresence>
            {p.media}
          </div>
        </motion.li>
      ))}
    </ol>
  );
}

export const fold = {
  initial: { height: 0, opacity: 0 },
  animate: { height: "auto", opacity: 1 },
  exit: { height: 0, opacity: 0 },
  transition: { type: "spring", stiffness: 420, damping: 42 },
} as const;

// one request, one card: the steps while it works, the finished piece after
export function RunCard({
  title,
  phases,
  running,
  meta,
  picture,
  action,
}: {
  title: string;
  phases: RunPhase[];
  running: boolean;
  meta: ReactNode;
  picture?: string;
  action?: ReactNode;
}) {
  const [open, setOpen] = useState<boolean | null>(null);
  const shown = open ?? running;
  return (
    <motion.section
      {...enter}
      aria-label={title}
      className="overflow-hidden rounded-[12px] border border-border bg-surface-raised"
    >
      <header className="flex items-center gap-2.5 p-3">
        {!running && picture && (
          <motion.img
            src={picture}
            alt=""
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="size-11 shrink-0 rounded-[6px] bg-canvas object-contain"
          />
        )}
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 font-medium text-sm">{title}</h3>
          <p className="truncate text-fg-muted text-xs tabular-nums">{meta}</p>
        </div>
        {!running && action}
        <button
          type="button"
          aria-expanded={shown}
          aria-label={shown ? "Hide steps" : "Show steps"}
          onClick={() => setOpen(!shown)}
          className="grid size-7 shrink-0 place-items-center rounded-[6px] text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
        >
          <ChevronDown
            size={15}
            strokeWidth={1.5}
            className={cn("transition-transform duration-(--duration-base)", shown && "rotate-180")}
          />
        </button>
      </header>
      <AnimatePresence initial={false}>
        {shown && (
          <motion.div {...fold} className="overflow-hidden">
            <div className="border-border border-t p-3">
              <Stepper phases={phases} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}

const CHANGE = { done: PenLine, failed: TriangleAlert, skipped: CircleSlash, instant: Zap };

// a quick edit or a typed command: one line with a way back
export function ChangeRow({
  state,
  label,
  note,
  action,
  onHover,
}: {
  state: keyof typeof CHANGE | "running" | "paused";
  label: string;
  note?: string;
  action?: ReactNode;
  onHover?: (on: boolean) => void;
}) {
  const Icon = state === "running" || state === "paused" ? null : CHANGE[state];
  return (
    <motion.div
      {...enter}
      onMouseEnter={() => onHover?.(true)}
      onMouseLeave={() => onHover?.(false)}
      className="flex min-h-9 items-center gap-2.5 rounded-[12px] border border-border bg-surface-raised py-1 pr-1.5 pl-3 text-sm"
    >
      {Icon ? (
        <Icon size={14} strokeWidth={1.5} className="shrink-0 text-fg-muted" />
      ) : (
        <Node state={state === "paused" ? "paused" : "active"} />
      )}
      {state === "running" ? (
        <Shimmer className="min-w-0 flex-1 truncate">{label}</Shimmer>
      ) : (
        <span className="min-w-0 flex-1 truncate">{label}</span>
      )}
      {note && <span className="shrink-0 pr-1.5 text-fg-subtle text-xs">{note}</span>}
      {action}
    </motion.div>
  );
}

// the quiet button that sits on a finished card or row
export function CardAction({
  children,
  ...p
}: {
  children: ReactNode;
  onClick: () => void;
  title?: string;
}) {
  return (
    <button
      type="button"
      {...p}
      className="h-7 shrink-0 rounded-[6px] px-2 text-fg-muted text-xs transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
    >
      {children}
    </button>
  );
}
