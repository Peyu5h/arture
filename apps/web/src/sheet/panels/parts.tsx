import { type Rect, readRef, rectName, refRect } from "@arture/sheet";
import { Input } from "@arture/ui";
import type { ReactNode } from "react";

export const FULL = ["#c8402a", "#dd9b3c", "#3d7d38", "#2a737c", "#3464b5", "#7d457f"];
export const NAMES = ["Red", "Amber", "Green", "Teal", "Blue", "Plum", "Grey"];

export const Of = ({ at, children }: { at: string; children?: ReactNode }) => (
  <p className="pb-2 text-fg-muted text-xs">
    Of <span className="text-fg tabular-nums">{at}</span>
    {children}
  </p>
);

// something that is written down once somebody is done with it
export function Written({
  label,
  value,
  placeholder,
  type = "text",
  onDone,
}: {
  label: string;
  value: string;
  placeholder?: string;
  type?: "text" | "number" | "date";
  onDone: (v: string) => void;
}) {
  return (
    <Input
      // another one takes its place when a step back changes it
      key={value}
      type={type}
      step="any"
      aria-label={label}
      defaultValue={value}
      placeholder={placeholder}
      onBlur={(e) => e.target.value !== value && onDone(e.target.value)}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      className="h-7 min-w-0"
    />
  );
}

// the cells something is for, which can be written like in a formula
export const Cells = ({ at, onDone }: { at: Rect; onDone: (b: Rect) => void }) => (
  <Written
    label="Cells"
    value={rectName(at)}
    onDone={(text) => {
      const ref = readRef(text.trim());
      if (ref && ref.sheet === undefined) onDone(refRect(ref));
    }}
  />
);

export function Dots({
  label,
  colors,
  value,
  onPick,
}: {
  label: string;
  colors: readonly string[];
  value: string | undefined;
  onPick: (c: string) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1.5">
      {colors.map((c, i) => (
        // biome-ignore lint/a11y/useSemanticElements: a button shows the colour itself
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={value === c}
          aria-label={NAMES[i]}
          onClick={() => onPick(c)}
          style={{ background: c }}
          className="size-5 rounded-xs border border-border-strong focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-1 aria-checked:outline-2 aria-checked:outline-fg aria-checked:outline-offset-1"
        />
      ))}
    </div>
  );
}
