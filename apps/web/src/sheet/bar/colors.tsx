import { cn, Popover, PopoverContent, PopoverTrigger, Tooltip } from "@arture/ui";
import { ChevronDown } from "lucide-react";
import { type ReactNode, useState } from "react";
import type { Session } from "../session";
import { back } from "./formats";
import { opener } from "./icons";

// a quiet set: greys, then each colour from a tint for grounds to a shade for words
const TINTS = [
  ["#ffffff", "#ededed", "#d4d4d4", "#a3a3a3", "#737373", "#404040", "#1a1a1a"],
  ["#fbe3df", "#f5b8ad", "#e5715c", "#c8402a", "#96301f"],
  ["#fbe9cf", "#f4cd8f", "#dd9b3c", "#ad6f14", "#77490a"],
  ["#dfeedd", "#b2d6ad", "#6ba964", "#3d7d38", "#285726"],
  ["#d8ecee", "#a3d0d5", "#4f9ca5", "#2a737c", "#1b4d54"],
  ["#dde7f8", "#afc7ee", "#5f8ddb", "#3464b5", "#234580"],
  ["#eee2ee", "#d7b8d8", "#a870ab", "#7d457f", "#573059"],
];
const names = ["Grey", "Red", "Amber", "Green", "Teal", "Blue", "Plum"];

export function Colors({
  s,
  label,
  value,
  none,
  children,
  onPick,
}: {
  s: Session;
  label: string;
  value: string | undefined;
  none: string;
  children: ReactNode;
  onPick: (c: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const pick = (c: string | null) => {
    onPick(c);
    setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip label={label}>
        <PopoverTrigger aria-label={label} className={opener}>
          <span className="flex flex-col items-center gap-px">
            {children}
            <span
              aria-hidden
              className="h-[3px] w-4 rounded-[1px] border border-border"
              style={{ background: value ?? "transparent" }}
            />
          </span>
          <ChevronDown size={10} strokeWidth={1.5} aria-hidden />
        </PopoverTrigger>
      </Tooltip>
      <PopoverContent
        className="w-auto p-2"
        aria-label={label}
        onCloseAutoFocus={(e) => back(e, s)}
      >
        <Swatches value={value} none={none} onPick={pick} />
      </PopoverContent>
    </Popover>
  );
}

export function Swatches({
  value,
  none,
  onPick,
}: {
  value: string | undefined;
  none: string;
  onPick: (c: string | null) => void;
}) {
  return (
    <div>
      <button
        type="button"
        onClick={() => onPick(null)}
        className="mb-2 h-7 w-full rounded-sm px-2 text-left text-sm hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring"
      >
        {none}
      </button>
      {TINTS.map((row, r) => (
        <div key={names[r]} className={cn("flex gap-1", r && "mt-1")}>
          {row.map((c, i) => (
            <button
              key={c}
              type="button"
              aria-label={`${names[r]} ${i + 1}`}
              aria-pressed={value === c}
              onClick={() => onPick(c)}
              style={{ background: c }}
              className="size-5 rounded-xs border border-border-strong focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-1 aria-pressed:outline-2 aria-pressed:outline-fg aria-pressed:outline-offset-1"
            />
          ))}
        </div>
      ))}
      <label className="relative mt-2 flex h-7 items-center gap-2 rounded-sm px-2 focus-within:outline-2 focus-within:outline-ring hover:bg-surface-hover">
        <span
          aria-hidden
          className="size-4 rounded-xs border border-border-strong"
          style={{ background: value ?? "transparent" }}
        />
        Any colour
        <input
          type="color"
          aria-label="Any colour"
          defaultValue={value ?? "#737373"}
          onBlur={(e) => e.target.value !== (value ?? "#737373") && onPick(e.target.value)}
          className="absolute inset-0 size-full cursor-default opacity-0"
        />
      </label>
    </div>
  );
}
