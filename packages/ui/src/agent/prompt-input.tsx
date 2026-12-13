"use client";

import { ArrowUp, Square } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useLayoutEffect, useRef } from "react";
import { cn } from "../cn";

// floating composer: context chips on top, auto-growing text, send that turns into stop
export function PromptInput({
  value,
  onChange,
  onSubmit,
  onStop,
  onFocusChange,
  running,
  disabled,
  placeholder,
  chips,
  hint,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  onStop?: () => void;
  onFocusChange?: (focused: boolean) => void;
  running?: boolean;
  disabled?: boolean;
  placeholder: string;
  chips?: ReactNode;
  hint?: ReactNode;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || value === undefined) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [value]);
  return (
    <form
      className="shrink-0 px-2 pb-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <div className="rounded-xl border border-border-strong bg-surface-raised shadow-xs transition-[border-color,box-shadow] duration-(--duration-fast) focus-within:border-border-control focus-within:shadow-md">
        {chips && <div className="flex flex-wrap items-center gap-1 px-2 pt-1.5">{chips}</div>}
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
          rows={1}
          placeholder={placeholder}
          aria-label="Message Arture"
          className="block max-h-40 min-h-8 w-full resize-none bg-transparent px-2.5 pt-2 pb-0.5 text-[13px] leading-5 outline-none placeholder:text-fg-subtle"
        />
        <div className="flex h-8 items-center gap-2 pr-1 pl-2.5">
          <span className="min-w-0 flex-1 truncate text-2xs text-fg-subtle">{hint}</span>
          <AnimatePresence mode="popLayout" initial={false}>
            {running ? (
              <motion.button
                key="stop"
                type="button"
                aria-label="Stop"
                onClick={onStop}
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.6, opacity: 0 }}
                className="grid size-7 place-items-center rounded-full bg-fg text-bg hover:bg-fg/85 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 active:scale-95"
              >
                <Square size={10} strokeWidth={0} fill="currentColor" />
                <svg
                  aria-hidden
                  viewBox="0 0 32 32"
                  className="absolute -inset-[3px] size-[34px] animate-spin [animation-duration:1.2s] motion-reduce:animate-none"
                >
                  <circle
                    cx="16"
                    cy="16"
                    r="14.5"
                    fill="none"
                    stroke="var(--fg)"
                    strokeOpacity=".25"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx="16"
                    cy="16"
                    r="14.5"
                    fill="none"
                    stroke="var(--fg)"
                    strokeWidth="1.5"
                    strokeDasharray="20 72"
                    strokeLinecap="round"
                  />
                </svg>
              </motion.button>
            ) : (
              <motion.button
                key="send"
                type="submit"
                aria-label="Send"
                disabled={disabled}
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.6, opacity: 0 }}
                className={cn(
                  "grid size-7 place-items-center rounded-full bg-fg text-bg transition-[background-color,transform] hover:bg-fg/85 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 active:scale-95",
                  "disabled:bg-surface-active disabled:text-fg-subtle",
                )}
              >
                <ArrowUp size={15} strokeWidth={2} />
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
      className="flex h-5 max-w-full items-center gap-1 rounded-md border border-border bg-surface pr-1 pl-1.5 text-2xs text-fg-muted"
    >
      {icon}
      <span className="truncate">{label}</span>
      {onClear && (
        <button
          type="button"
          aria-label={`Clear ${label}`}
          onClick={onClear}
          className="grid size-3.5 place-items-center rounded-sm hover:bg-surface-active hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
        >
          <svg aria-hidden viewBox="0 0 10 10" className="size-2">
            <path d="M2 2l6 6M8 2l-6 6" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </button>
      )}
    </span>
  );
}
