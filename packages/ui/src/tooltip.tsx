"use client";

import { Tooltip as T } from "radix-ui";
import type { ReactNode } from "react";
import { Kbd } from "./kbd";

export function TooltipProvider({ children }: { children: ReactNode }) {
  return (
    <T.Provider delayDuration={400} skipDelayDuration={300}>
      {children}
    </T.Provider>
  );
}

export function Tooltip({
  label,
  keys,
  side = "bottom",
  children,
}: {
  label: string;
  keys?: string;
  side?: "top" | "right" | "bottom" | "left";
  children: ReactNode;
}) {
  return (
    <T.Root>
      <T.Trigger asChild>{children}</T.Trigger>
      <T.Portal>
        <T.Content
          side={side}
          sideOffset={6}
          className="z-(--z-tooltip) flex max-w-60 items-center gap-2 rounded-sm bg-n-12 px-2 py-1 text-n-1 text-xs data-[state=closed]:animate-out data-[state=delayed-open]:animate-in data-[state=closed]:fade-out-0 data-[state=delayed-open]:fade-in-0"
        >
          {label}
          {keys && <Kbd className="border-transparent bg-n-1/15 text-n-1">{keys}</Kbd>}
        </T.Content>
      </T.Portal>
    </T.Root>
  );
}
