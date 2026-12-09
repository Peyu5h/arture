"use client";

import { Dialog as D } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "./cn";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

const widths = { sm: "max-w-100", md: "max-w-130", lg: "max-w-180" };

export function DialogContent({
  className,
  size = "sm",
  title,
  description,
  children,
  ...props
}: ComponentProps<typeof D.Content> & {
  size?: keyof typeof widths;
  title: string;
  description?: ReactNode;
}) {
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-(--z-dialog) bg-overlay data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
      <D.Content
        data-slot="dialog"
        {...(description ? {} : { "aria-describedby": undefined })}
        className={cn(
          "fixed inset-x-4 top-1/2 z-(--z-dialog) mx-auto flex -translate-y-1/2 flex-col gap-4 rounded-lg bg-surface-raised p-4 text-fg text-sm shadow-lg outline-none duration-(--duration-base) ease-(--ease-out) data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
          widths[size],
          className,
        )}
        {...props}
      >
        <div className="flex flex-col gap-1">
          <D.Title className="font-semibold text-base">{title}</D.Title>
          {description ? (
            <D.Description className="text-fg-muted">{description}</D.Description>
          ) : null}
        </div>
        {children}
      </D.Content>
    </D.Portal>
  );
}

export function DialogFooter({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("flex justify-end gap-2", className)} {...props} />;
}
