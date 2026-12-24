"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "../cn";
import { enter } from "./conversation";
import { Shimmer } from "./shimmer";

// pictures beside their words in the panel, three across under the canvas of a phone
export function Options({
  title,
  busy,
  close,
  children,
  more,
}: {
  title: string;
  busy: boolean;
  close: ReactNode;
  children: ReactNode;
  more?: ReactNode;
}) {
  return (
    <motion.section {...enter} aria-label={title} className="flex flex-col gap-2">
      <header className="flex min-h-7 items-center gap-1">
        <h3 className="min-w-0 flex-1 font-medium text-sm">
          <Shimmer active={busy}>{title}</Shimmer>
        </h3>
        {close}
      </header>
      <ul className="grid gap-2 max-md:grid-cols-3">{children}</ul>
      {more}
    </motion.section>
  );
}

const card =
  "relative flex min-w-0 gap-3 rounded-[12px] border p-2 max-md:flex-col max-md:gap-1.5 max-md:p-1.5";
// the same height whatever the shape of the page, so nothing moves when it is known
const frame = "h-37 shrink-0 overflow-hidden rounded-[6px] max-md:h-auto max-md:w-full";

export function Option({
  name,
  idea,
  ratio,
  selected,
  onSelect,
  picture,
  doing,
  note,
  actions,
}: {
  name: string;
  idea: string;
  // width by height of the page
  ratio: number;
  selected: boolean;
  onSelect: () => void;
  picture: ReactNode;
  // what is happening to it now
  doing?: string | undefined;
  note?: string | undefined;
  actions?: ReactNode;
}) {
  const wide = ratio > 1.3;
  return (
    <motion.li
      {...enter}
      className={cn(
        card,
        "bg-surface-raised transition-colors",
        wide && "flex-col gap-2",
        selected ? "border-selection" : "border-border hover:border-border-strong",
      )}
    >
      <button
        type="button"
        aria-label={`Show ${name} on the canvas`}
        aria-pressed={selected}
        onClick={onSelect}
        className="absolute inset-0 rounded-[12px] focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
      />
      <div
        className={cn("pointer-events-none relative", frame, wide && "h-auto w-full")}
        style={{ aspectRatio: ratio }}
      >
        {picture}
      </div>
      <div className="pointer-events-none relative flex min-w-0 flex-1 flex-col">
        <h4 className="truncate font-medium text-sm max-md:text-xs">{name}</h4>
        <p className="line-clamp-4 text-pretty text-fg-muted text-xs leading-normal max-md:hidden">
          {idea}
        </p>
        <div className="mt-auto flex min-h-7 flex-wrap items-center gap-1 pt-1 text-xs">
          {doing && <Shimmer className="truncate">{doing}</Shimmer>}
          {note && <span className="w-full text-fg-muted">{note}</span>}
          {actions}
        </div>
      </div>
    </motion.li>
  );
}

// one that nobody has thought of yet
export function OptionSkeleton({ ratio }: { ratio: number }) {
  const bar = "h-3 rounded-xs bg-surface-hover";
  return (
    <li aria-busy className={cn(card, "animate-pulse border-border")}>
      <div className={cn(frame, "bg-surface-hover")} style={{ aspectRatio: ratio }} />
      <div className="flex flex-1 flex-col gap-2 pt-1">
        <div className={cn(bar, "w-1/2")} />
        <div className={cn(bar, "max-md:hidden")} />
        <div className={cn(bar, "w-3/4 max-md:hidden")} />
      </div>
    </li>
  );
}
