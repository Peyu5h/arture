import { cn, Input } from "@arture/ui";
import type { ComponentProps, ReactNode } from "react";

export const AREA =
  "field-sizing-content block w-full resize-none rounded-sm border border-border-strong bg-bg px-2 py-1.5 shadow-well text-sm leading-5 outline-none transition-[border-color,box-shadow] duration-(--duration-fast) placeholder:text-fg-subtle hover:border-border-control focus:border-ring focus:ring-3 focus:ring-ring/20";

// a line to write on, under its name
export function Field({
  label,
  value,
  onChange,
  field,
  className,
  children,
  ...rest
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  // how the rest of the editor calls it
  field: string;
  children?: ReactNode;
} & Omit<ComponentProps<"input">, "onChange" | "value">) {
  return (
    <div className={cn("min-w-0", className)}>
      {/* biome-ignore lint/a11y/noLabelWithoutControl: the box is inside */}
      <label>
        <span className="mb-1 block text-fg-muted text-xs">{label}</span>
        <Input
          data-field={field}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete="off"
          {...rest}
        />
      </label>
      {children}
    </div>
  );
}

export function Area({
  label,
  value,
  onChange,
  field,
  rows = 2,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  field: string;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-fg-muted text-xs">{label}</span>
      <textarea
        data-field={field}
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={AREA}
      />
    </label>
  );
}
