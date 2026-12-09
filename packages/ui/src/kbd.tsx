import type { ComponentProps } from "react";
import { cn } from "./cn";

export function Kbd({ className, ...props }: ComponentProps<"kbd">) {
  return (
    <kbd
      className={cn(
        "inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[2px] border border-border bg-surface-hover px-1 font-mono text-2xs text-fg-muted",
        className,
      )}
      {...props}
    />
  );
}
