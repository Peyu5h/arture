"use client";

import { ArrowDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { StickToBottom, useStickToBottomContext } from "use-stick-to-bottom";
import { cn } from "../cn";
import { Shimmer } from "./shimmer";

export const enter = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { type: "spring", stiffness: 420, damping: 36 },
} as const;

// the message list; follows new content unless the user scrolled up
export function Conversation({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <StickToBottom
      className={cn("relative min-h-0 flex-1 overflow-y-hidden", className)}
      initial="instant"
      resize="smooth"
      role="log"
    >
      <StickToBottom.Content
        // the library keeps room for a scrollbar on both sides, which pushes text off the grid
        scrollClassName="[scrollbar-gutter:auto]! [scrollbar-width:thin]"
        className="flex flex-col gap-5 px-3 pt-4 pb-5"
      >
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
          initial={{ opacity: 0, y: 6, x: "-50%" }}
          animate={{ opacity: 1, y: 0, x: "-50%" }}
          exit={{ opacity: 0, y: 6, x: "-50%" }}
          onClick={() => scrollToBottom()}
          className="absolute bottom-2 left-1/2 grid size-8 place-items-center rounded-full border border-border bg-surface-raised text-fg-muted shadow-md hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
        >
          <ArrowDown size={15} strokeWidth={1.5} />
        </motion.button>
      )}
    </AnimatePresence>
  );
}

export function UserBubble({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <motion.div
      {...enter}
      {...(label && { role: "group", "aria-label": label })}
      className="ml-auto w-fit max-w-[88%] whitespace-pre-wrap rounded-[12px] rounded-br-[4px] bg-surface-active px-3 py-2 text-sm"
    >
      {children}
    </motion.div>
  );
}

export function AssistantTurn({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-3">{children}</div>;
}

const BOLD = /(\*\*.+?\*\*)/g;

// reply text; new words fade in while it streams
export function Response({ children, streaming }: { children: string; streaming?: boolean }) {
  return (
    <p className="whitespace-pre-line text-fg text-sm leading-[1.6]">
      {children.split(BOLD).map((t, i) => {
        const bold = t.length > 4 && t.startsWith("**") && t.endsWith("**");
        const words = <Words text={bold ? t.slice(2, -2) : t} fade={!!streaming} />;
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: text only ever appends
          <span key={i} className={bold ? "font-medium" : undefined}>
            {words}
          </span>
        );
      })}
    </p>
  );
}

function Words({ text, fade }: { text: string; fade: boolean }) {
  if (!fade) return text;
  return text.split(/(?<=\s)/).map((w, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: words only ever append
    <span key={i} className="animate-word motion-reduce:animate-none">
      {w}
    </span>
  ));
}

// before there is anything to show
export function Thinking({ children = "Thinking" }: { children?: string }) {
  return (
    <motion.p {...enter} className="text-sm">
      <Shimmer>{children}</Shimmer>
    </motion.p>
  );
}

// what to try next, under a finished piece
export function FollowUps({ items }: { items: { label: string; onPick: () => void }[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Next">
      {items.map((s, i) => (
        <motion.li
          key={s.label}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 + 0.05 * i, duration: 0.2 }}
        >
          <button
            type="button"
            onClick={s.onPick}
            className="h-7 rounded-full border border-border px-3 text-fg-muted text-xs transition-colors hover:border-border-strong hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
          >
            {s.label}
          </button>
        </motion.li>
      ))}
    </ul>
  );
}
