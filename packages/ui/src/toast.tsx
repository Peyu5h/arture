"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";

export { toast } from "sonner";

export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      position="bottom-right"
      visibleToasts={3}
      gap={8}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-90 items-start gap-2 rounded-md border border-border bg-surface-raised p-3 text-fg text-sm shadow-md",
          title: "font-medium",
          description: "text-fg-muted",
          icon: "mt-0.5 size-4 [&_svg]:size-4",
          success: "[&_[data-icon]]:text-success",
          error: "[&_[data-icon]]:text-danger",
          warning: "[&_[data-icon]]:text-warning",
          info: "[&_[data-icon]]:text-fg-muted",
          actionButton:
            "ml-auto h-6 shrink-0 rounded-sm px-2 font-medium text-fg-muted text-xs hover:bg-surface-hover hover:text-fg",
          cancelButton: "h-6 shrink-0 rounded-sm px-2 text-fg-muted text-xs hover:bg-surface-hover",
        },
      }}
      {...props}
    />
  );
}
