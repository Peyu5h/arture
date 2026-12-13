"use client";

import { ArrowRight, ShieldAlert } from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { Button } from "../button";
import { enter } from "./conversation";

// a write that waits for the user: what it does, before and after, approve or keep
export function ConfirmCard({
  title,
  summary,
  before,
  after,
  onApprove,
  onReject,
}: {
  title: string;
  summary: string;
  before: ReactNode;
  after: ReactNode;
  onApprove: () => void;
  onReject: () => void;
}) {
  return (
    <motion.section
      {...enter}
      aria-label={title}
      className="rounded-[10px] border border-border-strong bg-surface text-xs"
    >
      <header className="flex items-start gap-2 px-2.5 pt-2.5">
        <ShieldAlert size={14} strokeWidth={1.5} className="mt-px shrink-0 text-warning-text" />
        <div className="min-w-0">
          <h3 className="font-medium leading-snug">{title}</h3>
          <p className="mt-0.5 text-fg-muted">{summary}</p>
        </div>
      </header>
      <div className="flex items-center gap-1.5 px-2.5 pt-2.5">
        <figure className="min-w-0 flex-1">
          <div className="grid aspect-[4/3] place-items-center overflow-hidden rounded-md border border-border bg-canvas p-1">
            {before}
          </div>
          <figcaption className="mt-1 text-2xs text-fg-subtle">Before</figcaption>
        </figure>
        <ArrowRight size={13} strokeWidth={1.5} className="-mt-4 shrink-0 text-fg-subtle" />
        <figure className="min-w-0 flex-1">
          <div className="grid aspect-[4/3] place-items-center overflow-hidden rounded-md border border-border bg-canvas p-1">
            {after}
          </div>
          <figcaption className="mt-1 text-2xs text-fg-subtle">After</figcaption>
        </figure>
      </div>
      <div className="flex justify-end gap-1 p-2.5 pt-2">
        <Button size="sm" variant="ghost" onClick={onReject}>
          Keep as is
        </Button>
        <Button size="sm" className="bg-fg text-bg hover:bg-fg/85" onClick={onApprove}>
          Approve
        </Button>
      </div>
    </motion.section>
  );
}
