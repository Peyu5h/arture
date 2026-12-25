import { cn } from "@arture/ui";
import { iconBtn } from "@/editor/toolbar";

export const icon = {
  size: 16,
  strokeWidth: 1.25,
  absoluteStrokeWidth: true,
  "aria-hidden": true,
} as const;
export const tool = cn(iconBtn, "size-7 shrink-0");
export const on = "bg-surface-active";
// opens something: the mark and a small arrow
export const opener =
  "flex h-7 shrink-0 items-center gap-1 rounded-sm px-1.5 text-fg transition-colors duration-(--duration-fast) hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 active:bg-surface-active data-[state=open]:bg-surface-active disabled:text-fg-disabled";
