import type { ReactNode } from "react";
import { cn } from "../cn";

const SWEEP = `linear-gradient(90deg, var(--fg-subtle) 0%, var(--fg-subtle) 38%, var(--fg) 50%, var(--fg-subtle) 62%, var(--fg-subtle) 100%)`;

// one ink tone sweeping across a status label (design system 8); plain text when inactive
export function Shimmer({
  children,
  active = true,
  className,
}: {
  children: ReactNode;
  active?: boolean;
  className?: string;
}) {
  if (!active) return <span className={className}>{children}</span>;
  return (
    <span
      className={cn(
        "animate-shimmer bg-clip-text text-transparent motion-reduce:animate-none motion-reduce:bg-none! motion-reduce:text-fg-muted",
        className,
      )}
      style={{ backgroundImage: SWEEP, backgroundSize: "250% 100%" }}
    >
      {children}
    </span>
  );
}
