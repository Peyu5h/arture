import type { ComponentProps } from "react";
import { cn } from "./cn";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      data-slot="input"
      className={cn(
        "h-8 w-full rounded-sm border border-border-strong bg-bg px-2 shadow-well text-sm text-fg outline-none transition-[border-color,box-shadow] duration-(--duration-fast) placeholder:text-fg-subtle hover:border-border-control focus:border-ring focus:ring-3 focus:ring-ring/20 disabled:bg-bg-subtle disabled:text-fg-disabled aria-invalid:border-danger",
        className,
      )}
      {...props}
    />
  );
}
