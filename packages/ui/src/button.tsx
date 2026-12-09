import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "./cn";

export const buttonVariants = cva(
  "inline-flex shrink-0 select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-sm font-medium text-sm transition-[color,background-color,border-color,box-shadow] duration-(--duration-fast) focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-1 disabled:pointer-events-none disabled:bg-bg-subtle disabled:text-fg-subtle [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "bg-accent text-accent-fg shadow-ctl-accent hover:bg-accent-hover active:shadow-none disabled:shadow-none",
        secondary:
          "border border-border-strong bg-surface-raised text-fg shadow-ctl hover:border-border-control hover:bg-surface-raised-hover active:shadow-none disabled:shadow-none",
        ghost: "text-fg-muted hover:bg-surface-hover hover:text-fg active:bg-surface-active",
        subtle: "bg-surface-hover text-fg hover:bg-surface-active",
        danger: "bg-danger text-danger-fg hover:opacity-90",
        link: "h-auto px-0 text-link underline-offset-2 hover:underline",
      },
      size: {
        xs: "h-6 px-2 text-xs",
        sm: "h-7 px-2.5",
        md: "h-8 px-3",
        lg: "h-10 px-4 text-base",
        icon: "size-7",
      },
    },
    defaultVariants: { variant: "secondary", size: "sm" },
  },
);

export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
