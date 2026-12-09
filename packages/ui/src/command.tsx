"use client";

import { Command as C } from "cmdk";
import { Dialog as D } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "./cn";

export function Command({ className, ...props }: ComponentProps<typeof C>) {
  return (
    <C data-slot="command" className={cn("flex flex-col text-fg text-sm", className)} {...props} />
  );
}

export function CommandInput({ className, ...props }: ComponentProps<typeof C.Input>) {
  return (
    <div className="flex h-11 items-center gap-2 border-border border-b px-3">
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden="true"
        className="size-4 shrink-0 text-fg-subtle"
      >
        <circle cx="7" cy="7" r="4.5" />
        <path d="m10.5 10.5 3 3" />
      </svg>
      <C.Input
        className={cn(
          "h-full flex-1 bg-transparent outline-none placeholder:text-fg-subtle",
          className,
        )}
        {...props}
      />
    </div>
  );
}

export function CommandList({ className, ...props }: ComponentProps<typeof C.List>) {
  return (
    <C.List className={cn("max-h-90 scroll-py-1 overflow-y-auto p-1", className)} {...props} />
  );
}

export function CommandEmpty({ className, ...props }: ComponentProps<typeof C.Empty>) {
  return <C.Empty className={cn("px-2 py-6 text-center text-fg-muted", className)} {...props} />;
}

export function CommandGroup({ className, ...props }: ComponentProps<typeof C.Group>) {
  return (
    <C.Group
      className={cn(
        "[&_[cmdk-group-heading]]:flex [&_[cmdk-group-heading]]:h-6 [&_[cmdk-group-heading]]:items-center [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:text-2xs [&_[cmdk-group-heading]]:text-fg-subtle",
        className,
      )}
      {...props}
    />
  );
}

export function CommandItem({
  className,
  shortcut,
  children,
  ...props
}: ComponentProps<typeof C.Item> & { shortcut?: string }) {
  return (
    <C.Item
      className={cn(
        "flex h-8 cursor-default select-none items-center gap-2 rounded-sm px-2 outline-none data-[disabled=true]:pointer-events-none data-[selected=true]:bg-surface-hover data-[disabled=true]:text-fg-disabled [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-fg-muted",
        className,
      )}
      {...props}
    >
      {children}
      {shortcut && <span className="ml-auto font-mono text-2xs text-fg-subtle">{shortcut}</span>}
    </C.Item>
  );
}

export function CommandSeparator({ className, ...props }: ComponentProps<typeof C.Separator>) {
  return <C.Separator className={cn("-mx-1 my-1 h-px bg-border", className)} {...props} />;
}

export function CommandPalette({
  open,
  onOpenChange,
  label = "Command palette",
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  label?: string;
  children: ReactNode;
}) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-(--z-dialog) bg-overlay data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <D.Content
          aria-describedby={undefined}
          className="fixed inset-x-4 top-1/5 z-(--z-dialog) mx-auto max-w-140 overflow-hidden rounded-lg bg-surface-raised shadow-lg outline-none duration-(--duration-fast) data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
        >
          <D.Title className="sr-only">{label}</D.Title>
          <Command label={label} loop>
            {children}
          </Command>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
