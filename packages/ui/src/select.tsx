"use client";

import { Select as S } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "./cn";
import { floating } from "./menu";

function Chevron() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
      className="size-3.5 text-fg-muted"
    >
      <path d="m4 6 4 4 4-4" />
    </svg>
  );
}

export const Select = S.Root;
export const SelectValue = S.Value;

export function SelectTrigger({ className, children, ...props }: ComponentProps<typeof S.Trigger>) {
  return (
    <S.Trigger
      data-slot="select"
      className={cn(
        "flex h-7 w-full items-center justify-between gap-2 rounded-sm border border-border-strong bg-surface-raised px-2 text-sm text-fg shadow-ctl outline-none transition-[border-color,background-color,box-shadow] duration-(--duration-fast) hover:border-border-control hover:bg-surface-raised-hover focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25 disabled:bg-bg-subtle disabled:text-fg-disabled data-placeholder:text-fg-subtle",
        className,
      )}
      {...props}
    >
      {children}
      <S.Icon asChild>
        <Chevron />
      </S.Icon>
    </S.Trigger>
  );
}

export function SelectContent({ className, children, ...props }: ComponentProps<typeof S.Content>) {
  return (
    <S.Portal>
      <S.Content
        position="popper"
        sideOffset={4}
        className={cn(
          floating,
          "max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width)",
          className,
        )}
        {...props}
      >
        <S.Viewport>{children}</S.Viewport>
      </S.Content>
    </S.Portal>
  );
}

export function SelectItem({ className, children, ...props }: ComponentProps<typeof S.Item>) {
  return (
    <S.Item
      className={cn(
        "relative flex h-7 cursor-default select-none items-center rounded-sm pr-7 pl-2 outline-none data-disabled:pointer-events-none data-highlighted:bg-surface-hover data-disabled:text-fg-disabled",
        className,
      )}
      {...props}
    >
      <S.ItemText>{children}</S.ItemText>
      <S.ItemIndicator className="absolute right-2">
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
          className="size-3.5"
        >
          <path d="m3.5 8.5 3 3 6-7" />
        </svg>
      </S.ItemIndicator>
    </S.Item>
  );
}
