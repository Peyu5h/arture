"use client";

import { ToggleGroup } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "./cn";

export interface SegmentedItem<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

export function SegmentedControl<T extends string>({
  items,
  value,
  onChange,
  label,
  className,
}: {
  items: readonly SegmentedItem<T>[];
  value: T | undefined;
  onChange: (value: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <ToggleGroup.Root
      type="single"
      aria-label={label}
      value={value ?? ""}
      onValueChange={(v) => v && onChange(v as T)}
      className={cn("inline-flex h-7 rounded-md bg-a-4 p-0.5", className)}
    >
      {items.map((item) => (
        <ToggleGroup.Item
          key={item.value}
          value={item.value}
          aria-label={item.icon ? item.label : undefined}
          title={item.icon ? item.label : undefined}
          className={cn(
            "inline-flex h-6 items-center justify-center gap-1.5 rounded-sm px-2 font-medium text-fg-muted text-xs transition-colors duration-(--duration-fast) hover:text-fg focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 data-[state=on]:bg-surface-raised data-[state=on]:text-fg data-[state=on]:shadow-ctl data-[state=on]:ring-1 data-[state=on]:ring-a-5",
            item.icon && "w-6 px-0",
          )}
        >
          {item.icon ?? item.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
