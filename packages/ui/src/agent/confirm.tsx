"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { Button } from "../button";
import { enter } from "./conversation";

// a change that waits for a yes: what happens, before and after. it takes the message box's place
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
      className="mx-3 mb-3 flex shrink-0 flex-col gap-3 rounded-[12px] border border-border-strong bg-surface-raised p-3 shadow-md"
    >
      <div>
        <h3 className="font-medium text-sm">{title}</h3>
        <p className="line-clamp-3 text-fg-muted text-xs">{summary}</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {(
          [
            ["Now", before],
            ["After", after],
          ] as const
        ).map(([name, view]) => (
          <figure key={name} className="flex flex-col gap-1.5">
            <div className="grid aspect-4/3 place-items-center overflow-hidden rounded-[8px] bg-canvas p-1.5">
              {view}
            </div>
            <figcaption className="text-center text-2xs text-fg-subtle">{name}</figcaption>
          </figure>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" className="h-9 rounded-[8px]" onClick={onReject}>
          Keep as is
        </Button>
        <Button
          className="h-9 rounded-[8px] border-transparent bg-fg text-bg shadow-none hover:bg-fg/85"
          onClick={onApprove}
        >
          Approve
        </Button>
      </div>
    </motion.section>
  );
}
