"use client";

import { ArrowUp, Square } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useEffect, useLayoutEffect, useRef } from "react";

const pop = {
  initial: { scale: 0.7, opacity: 0 },
  animate: { scale: 1, opacity: 1 },
  exit: { scale: 0.7, opacity: 0 },
  transition: { type: "spring", stiffness: 600, damping: 34 },
} as const;
const round =
  "grid size-8 shrink-0 place-items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 active:scale-95";

// the message box: auto-growing text, then one row with what it applies to and send or stop
export function PromptInput({
  value,
  focus = 0,
  onChange,
  onSubmit,
  onStop,
  onFocusChange,
  running,
  disabled,
  readOnly,
  placeholder,
  children,
}: {
  // a new number puts the caret in the box
  focus?: number;
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  onStop?: () => void;
  onFocusChange?: (focused: boolean) => void;
  running?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  placeholder: string;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || value === undefined) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [value]);
  // except on touch, where that opens the keyboard over half the design
  useEffect(() => {
    if (focus && matchMedia("(pointer: fine)").matches) ref.current?.focus({ preventScroll: true });
  }, [focus]);
  const idle = running && !value.trim();
  return (
    <form
      className="shrink-0 px-3 pb-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <div className="rounded-[12px] border border-border-strong bg-surface-raised transition-[border-color,box-shadow] duration-(--duration-base) focus-within:border-border-control focus-within:shadow-md">
        <textarea
          ref={ref}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => onFocusChange?.(true)}
          onBlur={() => onFocusChange?.(false)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              onSubmit();
            }
          }}
          readOnly={readOnly}
          rows={2}
          placeholder={placeholder}
          aria-label="Message Arture"
          className="block max-h-45 min-h-13 w-full resize-none bg-transparent px-3 pt-3 text-sm outline-none placeholder:text-fg-subtle"
        />
        <div className="flex h-12 items-center gap-1.5 px-2">
          <div className="flex min-w-0 flex-1 items-center gap-1.5">{children}</div>
          <AnimatePresence mode="popLayout" initial={false}>
            {running && (
              <motion.button
                key="stop"
                type="button"
                aria-label="Stop"
                title="Stop"
                onClick={onStop}
                {...pop}
                className={`${round} ${idle ? "bg-fg text-bg hover:bg-fg/85" : "bg-surface-active text-fg hover:bg-surface-selected"}`}
              >
                <Square size={11} strokeWidth={0} fill="currentColor" />
              </motion.button>
            )}
            {!idle && (
              <motion.button
                key="send"
                type="submit"
                aria-label={running ? "Add to queue" : "Send"}
                title={running ? "Runs after this one" : "Send"}
                disabled={disabled}
                {...pop}
                className={`${round} bg-fg text-bg hover:bg-fg/85 disabled:bg-surface-active disabled:text-fg-subtle`}
              >
                <ArrowUp size={16} strokeWidth={2} />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>
    </form>
  );
}

export function ContextChip({
  icon,
  label,
  onClear,
  title,
}: {
  icon: ReactNode;
  label: string;
  onClear?: () => void;
  title?: string;
}) {
  return (
    <span
      title={title}
      className="flex h-7 min-w-0 items-center gap-1.5 rounded-full bg-surface-hover px-2.5 text-fg-muted text-xs"
    >
      {icon}
      <span className="truncate">{label}</span>
      {onClear && (
        <button
          type="button"
          aria-label={`Clear ${label}`}
          onClick={onClear}
          className="-mr-1 grid size-4 shrink-0 place-items-center rounded-full hover:bg-surface-active hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
        >
          <svg aria-hidden viewBox="0 0 10 10" className="size-2">
            <path d="M2 2l6 6M8 2l-6 6" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </button>
      )}
    </span>
  );
}
