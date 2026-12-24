"use client";

import { ArrowDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { StickToBottom, useStickToBottomContext } from "use-stick-to-bottom";
import { cn } from "../cn";

// the message list; follows new content unless the user scrolled up
export function Conversation({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <StickToBottom
      className={cn("relative min-h-0 flex-1 overflow-y-hidden", className)}
      initial="smooth"
      resize="smooth"
      role="log"
    >
      <StickToBottom.Content className="flex flex-col gap-4 px-3 pt-3 pb-4">
        {children}
      </StickToBottom.Content>
      <ScrollToLatest />
    </StickToBottom>
  );
}

function ScrollToLatest() {
  const { isAtBottom, scrollToBottom } = useStickToBottomContext();
  return (
    <AnimatePresence>
      {!isAtBottom && (
        <motion.button
          type="button"
          aria-label="Scroll to latest"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 6 }}
          onClick={() => scrollToBottom()}
          className="absolute bottom-2 left-1/2 grid size-7 -translate-x-1/2 place-items-center rounded-full border border-border bg-surface-raised text-fg-muted shadow-sm hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
        >
          <ArrowDown size={14} strokeWidth={1.5} />
        </motion.button>
      )}
    </AnimatePresence>
  );
}

export const enter = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  transition: { type: "spring", stiffness: 500, damping: 38 },
} as const;

export function UserBubble({ children }: { children: ReactNode }) {
  return (
    <motion.div
      {...enter}
      className="ml-auto max-w-[85%] whitespace-pre-wrap rounded-[10px] bg-surface-active px-3 py-1.5 text-[13px] leading-5"
    >
      {children}
    </motion.div>
  );
}

export function AssistantTurn({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-1.5">{children}</div>;
}

// reply text; a caret blinks while it streams
export function Response({ children, streaming }: { children: string; streaming?: boolean }) {
  return (
    <motion.p {...enter} className="whitespace-pre-line text-[13px] text-fg leading-5">
      {/* models reach for bold; every other piece of the split sat between two pairs of stars */}
      {children.split(/\*\*(.+?)\*\*/g).map((t, i) =>
        i % 2 ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: text only ever appends
          <strong key={i} className="font-medium">
            {t}
          </strong>
        ) : (
          t
        ),
      )}
      {streaming && (
        <motion.span
          aria-hidden
          className="ml-0.5 inline-block h-3.5 w-[2px] translate-y-0.5 bg-fg"
          animate={{ opacity: [1, 0, 1] }}
          transition={{ duration: 0.9, repeat: Infinity }}
        />
      )}
    </motion.p>
  );
}

// before the first token: the shimmer label stands in for the reply
export function Pending({ label }: { label: ReactNode }) {
  return (
    <motion.div {...enter} className="flex h-5 items-center text-[13px]">
      {label}
    </motion.div>
  );
}
