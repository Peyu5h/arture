"use client";

import { cn, Tooltip } from "@arture/ui";
import {
  ArrowLeft,
  ArrowRight,
  type LucideIcon,
  Maximize,
  Minimize,
  Presentation,
  X,
} from "lucide-react";
import type { Ref } from "react";
import { slidesOf, step } from "./deck";
import { Elapsed } from "./elapsed";
import { canFull } from "./request";
import { type Show, useShow } from "./show";

function Btn({
  label,
  keys,
  icon: Icon,
  className,
  ...props
}: {
  label: string;
  keys: string;
  icon: LucideIcon;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <Tooltip label={label} keys={keys} side="top">
      <button
        type="button"
        aria-label={label}
        className={cn(
          "grid size-8 place-items-center rounded-sm text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-ring active:bg-white/15 disabled:pointer-events-none disabled:text-white/30 pointer-coarse:size-10",
          className,
        )}
        {...props}
      >
        <Icon size={16} strokeWidth={1.5} absoluteStrokeWidth />
      </button>
    </Tooltip>
  );
}

// always dark: it lies on a black stage, whatever the theme
export function Bar({
  ref,
  show,
  awake,
  full,
  onFull,
  onWindow,
  onLeave,
}: {
  ref: Ref<HTMLDivElement>;
  show: Show;
  awake: boolean;
  full: boolean;
  onFull: () => void;
  onWindow: () => void;
  onLeave: () => void;
}) {
  const { at, clock } = useShow(show);
  const slides = slidesOf(show.engine);
  const rule = <span aria-hidden className="mx-1 h-4 w-px bg-white/15" />;
  return (
    <div
      ref={ref}
      role="toolbar"
      aria-label="Presentation controls"
      // a press must not move the focus here, or space would press the button again
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onPointerUp={(e) => e.stopPropagation()}
      className={cn(
        "absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center rounded-md border border-white/15 bg-[#161614] p-1 text-sm text-white transition-opacity duration-(--duration-slow) focus-within:opacity-100",
        !awake && "pointer-events-none opacity-0",
      )}
    >
      <Btn
        label="Previous slide"
        keys="←"
        icon={ArrowLeft}
        disabled={!step(slides, at, -1)}
        onClick={() => show.act("back")}
      />
      <span className="min-w-14 whitespace-nowrap text-center tabular-nums">
        {slides.findIndex((s) => s.id === at) + 1} / {slides.length}
      </span>
      <Btn
        label="Next slide"
        keys="→"
        icon={ArrowRight}
        disabled={!step(slides, at, 1)}
        onClick={() => show.act("next")}
      />
      {rule}
      <Elapsed clock={clock} className="px-2 text-white/80 tabular-nums" />
      {rule}
      <Btn
        label="Presenter window"
        keys="S"
        icon={Presentation}
        onClick={onWindow}
        className="max-md:hidden max-lg:pointer-coarse:hidden"
      />
      {canFull() && (
        <Btn
          label={full ? "Leave full screen" : "Full screen"}
          keys="F"
          icon={full ? Minimize : Maximize}
          onClick={onFull}
        />
      )}
      <Btn label="Leave presentation" keys="Esc" icon={X} onClick={onLeave} />
    </div>
  );
}
