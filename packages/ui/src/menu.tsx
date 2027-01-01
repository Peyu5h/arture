"use client";

import { ContextMenu as C, DropdownMenu as D } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "./cn";

export const floating =
  "z-(--z-menu) min-w-45 rounded-md bg-surface-raised p-1 text-fg text-sm shadow-md outline-none data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:duration-(--duration-instant) data-[state=open]:duration-(--duration-fast)";

const item =
  "relative flex h-7 cursor-default select-none items-center gap-2 rounded-sm px-2 outline-none data-disabled:pointer-events-none data-highlighted:bg-surface-hover data-highlighted:text-fg data-disabled:text-fg-disabled data-[variant=danger]:text-danger-text [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-fg-muted data-[variant=danger]:[&_svg]:text-danger-text";

type ItemProps = { variant?: "default" | "danger"; shortcut?: string };

function Shortcut({ keys }: { keys?: string }) {
  return keys ? (
    <span className="ml-auto pl-4 font-mono text-2xs text-fg-subtle pointer-coarse:hidden">
      {keys}
    </span>
  ) : null;
}

export const Menu = D.Root;
export const MenuTrigger = D.Trigger;
export const MenuGroup = D.Group;

export function MenuContent({
  className,
  sideOffset = 4,
  ...props
}: ComponentProps<typeof D.Content>) {
  return (
    <D.Portal>
      <D.Content
        data-slot="menu"
        sideOffset={sideOffset}
        className={cn(
          floating,
          "max-h-(--radix-dropdown-menu-content-available-height) overflow-y-auto",
          className,
        )}
        {...props}
      />
    </D.Portal>
  );
}

export function MenuItem({
  className,
  variant = "default",
  shortcut,
  children,
  ...props
}: ComponentProps<typeof D.Item> & ItemProps) {
  return (
    <D.Item data-variant={variant} className={cn(item, className)} {...props}>
      {children}
      <Shortcut keys={shortcut} />
    </D.Item>
  );
}

export function MenuLabel({ className, ...props }: ComponentProps<typeof D.Label>) {
  return (
    <D.Label
      className={cn("flex h-6 items-center px-2 text-2xs text-fg-subtle", className)}
      {...props}
    />
  );
}

export function MenuSeparator({ className, ...props }: ComponentProps<typeof D.Separator>) {
  return <D.Separator className={cn("-mx-1 my-1 h-px bg-border", className)} {...props} />;
}

export const ContextMenu = C.Root;
export const ContextMenuTrigger = C.Trigger;

export function ContextMenuContent({ className, ...props }: ComponentProps<typeof C.Content>) {
  return (
    <C.Portal>
      <C.Content
        data-slot="context-menu"
        className={cn(
          floating,
          "max-h-(--radix-context-menu-content-available-height) overflow-y-auto",
          className,
        )}
        {...props}
      />
    </C.Portal>
  );
}

export function ContextMenuItem({
  className,
  variant = "default",
  shortcut,
  children,
  ...props
}: ComponentProps<typeof C.Item> & ItemProps) {
  return (
    <C.Item data-variant={variant} className={cn(item, className)} {...props}>
      {children}
      <Shortcut keys={shortcut} />
    </C.Item>
  );
}

export function ContextMenuSeparator({ className, ...props }: ComponentProps<typeof C.Separator>) {
  return <C.Separator className={cn("-mx-1 my-1 h-px bg-border", className)} {...props} />;
}

export const MenuRadioGroup = D.RadioGroup;

export function MenuRadioItem({
  className,
  children,
  ...props
}: ComponentProps<typeof D.RadioItem>) {
  return (
    <D.RadioItem className={cn(item, "pr-7", className)} {...props}>
      {children}
      <D.ItemIndicator className="absolute right-2">
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
          className="size-3.5 text-fg"
        >
          <path d="m3.5 8.5 3 3 6-7" />
        </svg>
      </D.ItemIndicator>
    </D.RadioItem>
  );
}
