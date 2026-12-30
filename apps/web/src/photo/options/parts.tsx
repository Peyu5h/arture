import { cn } from "@arture/ui";
import type { ReactNode } from "react";
import { iconBtn } from "@/editor/toolbar";

export const ic = {
  ...{ size: 16, strokeWidth: 1.25, absoluteStrokeWidth: true },
  "aria-hidden": true,
} as const;

export const Do = ({
  label,
  on,
  onClick,
  children,
}: {
  label: string;
  // for a button that stays pressed
  on?: boolean;
  onClick: () => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    aria-label={label}
    aria-pressed={on}
    title={label}
    onClick={onClick}
    className={cn(iconBtn, "size-7", on && "bg-surface-active")}
  >
    {children}
  </button>
);
