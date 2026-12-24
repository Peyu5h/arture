"use client";

import { Tooltip } from "@arture/ui";
import { Mascot, type Mood } from "@arture/ui/agent";
import { Palette, X } from "lucide-react";
import { motion } from "motion/react";
import { Component, type ReactNode } from "react";

const icon = { size: 15, strokeWidth: 1.5, absoluteStrokeWidth: true };
const btn =
  "grid size-7 place-items-center rounded-[6px] text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active";

export function DockHeader({
  mood,
  status,
  onClose,
  onStyles,
}: {
  mood: Mood;
  status: string;
  onClose: () => void;
  // opens the style variants for the page; absent where they cannot run
  onStyles?: () => void;
}) {
  return (
    // the same height and edge as the panel headers across the canvas
    <header className="flex h-10 shrink-0 items-center gap-2 border-border border-b pr-1.5 pl-3">
      <Mascot mood={mood} size={22} />
      <h2 className="font-medium text-sm">Arture</h2>
      <p aria-live="polite" className="min-w-0 flex-1 truncate text-fg-muted text-xs">
        <motion.span
          key={status}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
          className={status === "Ready" ? "sr-only" : undefined}
        >
          {status}
        </motion.span>
      </p>
      {onStyles && (
        <Tooltip label="Try other styles">
          <button type="button" aria-label="Try other styles" onClick={onStyles} className={btn}>
            <Palette {...icon} />
          </button>
        </Tooltip>
      )}
      <button type="button" aria-label="Close Ask Arture" onClick={onClose} className={btn}>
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
    <div role="status" className="space-y-1 rounded-[12px] border border-border p-3 text-xs">
      <p className="font-medium text-fg text-sm">{title}</p>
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
        <div className="p-3">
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
        </div>
      </>
    );
  }
}
