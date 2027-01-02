import { cn } from "@arture/ui";
import type { ReactNode } from "react";

export function Heading({ children, side }: { children: string; side?: ReactNode }) {
  return (
    <div className="flex h-7 items-center justify-between px-2 text-fg-subtle text-xs">
      <h3>{children}</h3>
      {side}
    </div>
  );
}

export function Filter({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string | undefined;
  onChange: (v: string | undefined) => void;
  options: readonly (readonly [value: string, label: string])[];
}) {
  return (
    <select
      aria-label={label}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value || undefined)}
      className={cn(
        "h-6 max-w-32 pointer-coarse:h-9 cursor-pointer rounded-xs bg-transparent px-1 text-xs transition-colors duration-(--duration-fast) hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring",
        value ? "text-fg" : "text-fg-subtle",
      )}
    >
      {options.map(([v, name]) => (
        <option key={v} value={v}>
          {name}
        </option>
      ))}
    </select>
  );
}
