"use client";

import type { ComponentProps } from "react";
import { Group, Separator } from "react-resizable-panels";
import { cn } from "./cn";

export { Panel as ResizablePanel, useDefaultLayout } from "react-resizable-panels";

export function ResizableGroup({ className, ...props }: ComponentProps<typeof Group>) {
  return <Group data-slot="resizable" className={cn("flex size-full", className)} {...props} />;
}

// 1px hairline, wider invisible hit area; turns ring on hover or drag
export function ResizableHandle({ className, ...props }: ComponentProps<typeof Separator>) {
  return (
    <Separator
      className={cn(
        "relative w-px bg-border outline-none transition-colors delay-150 duration-(--duration-fast) after:absolute after:inset-y-0 after:-left-0.5 after:w-1 data-[separator=active]:bg-ring data-[separator=focus]:bg-ring data-[separator=hover]:bg-ring aria-[orientation=horizontal]:h-px aria-[orientation=horizontal]:w-full aria-[orientation=horizontal]:after:inset-x-0 aria-[orientation=horizontal]:after:-top-0.5 aria-[orientation=horizontal]:after:left-0 aria-[orientation=horizontal]:after:h-1 aria-[orientation=horizontal]:after:w-full",
        className,
      )}
      {...props}
    />
  );
}
