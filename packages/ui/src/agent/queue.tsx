"use client";

import { ArrowUp, CornerDownRight, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { fold } from "./run";

const act =
  "grid size-6 shrink-0 place-items-center rounded-[6px] text-fg-subtle transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active";

// requests typed while the agent works; they run in order, tucked behind the message box
export function QueueTray({
  items,
  onRemove,
  onSend,
}: {
  items: { id: string; text: string }[];
  onRemove: (id: string) => void;
  // set when nothing is running, so a stopped queue can be started again
  onSend?: () => void;
}) {
  return (
    <AnimatePresence initial={false}>
      {items.length > 0 && (
        <motion.section {...fold} aria-label="Up next" className="mx-5 overflow-hidden">
          <ul className="rounded-t-[12px] border border-border border-b-0 bg-surface-raised px-1.5 pt-1.5 pb-1">
            <AnimatePresence initial={false}>
              {items.map((q, i) => (
                <motion.li key={q.id} layout {...fold} className="overflow-hidden">
                  <div className="flex h-7 items-center gap-2 pl-1.5 text-xs">
                    <CornerDownRight
                      size={13}
                      strokeWidth={1.5}
                      className="shrink-0 text-fg-subtle"
                    />
                    <span className="min-w-0 flex-1 truncate text-fg-muted">{q.text}</span>
                    {i === 0 && onSend && (
                      <button type="button" aria-label="Send now" onClick={onSend} className={act}>
                        <ArrowUp size={13} strokeWidth={1.75} />
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label={`Remove “${q.text}”`}
                      onClick={() => onRemove(q.id)}
                      className={act}
                    >
                      <X size={13} strokeWidth={1.5} />
                    </button>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
