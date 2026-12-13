"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Component, type ReactNode } from "react";
import { Mascot, type Mood } from "./mascot";

const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };

export function DockHeader({
  mood,
  status,
  onClose,
}: {
  mood: Mood;
  status: string;
  onClose: () => void;
}) {
  return (
    <header className="flex h-12 shrink-0 items-center gap-2.5 border-border border-b px-3">
      <Mascot mood={mood} size={26} />
      <div className="min-w-0 flex-1 leading-tight">
        <h2 className="font-medium text-sm">Arture</h2>
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={status}
            initial={{ opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -3 }}
            transition={{ duration: 0.15 }}
            aria-live="polite"
            className={
              mood === "thinking" || mood === "working"
                ? "shimmer-text truncate text-2xs"
                : "truncate text-2xs text-fg-muted"
            }
          >
            {status}
          </motion.p>
        </AnimatePresence>
      </div>
      <button
        type="button"
        aria-label="Close Ask Arture"
        onClick={onClose}
        className="grid size-7 place-items-center rounded-sm text-fg-muted hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
      >
        <X {...icon} />
      </button>
    </header>
  );
}

export function Loading() {
  return (
    <div aria-hidden className="space-y-2 p-3">
      <div className="h-4 w-3/4 animate-pulse rounded-sm bg-surface-hover" />
      <div className="h-4 w-1/2 animate-pulse rounded-sm bg-surface-hover" />
    </div>
  );
}

export function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="status" className="m-3 space-y-1 rounded-md border border-border p-3 text-xs">
      <p className="font-medium text-fg">{title}</p>
      <p className="text-fg-muted leading-relaxed">{children}</p>
    </div>
  );
}

// history fetch throws through suspense when the agent is down; keep the editor alive
export class Guard extends Component<
  { host: string; header: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <>
        {this.props.header}
        <Notice title="Cannot reach the agent">
          Tried <code className="font-mono text-fg">{this.props.host}</code>.{" "}
          <button
            type="button"
            onClick={() => this.setState({ failed: false })}
            className="underline underline-offset-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
          >
            Try again
          </button>
        </Notice>
      </>
    );
  }
}
