import { type BorderKind, border, type Edge } from "@arture/sheet";
import { Popover, PopoverContent, PopoverTrigger, SegmentedControl, Tooltip } from "@arture/ui";
import { ChevronDown, Grid2x2 } from "lucide-react";
import { useState } from "react";
import type { Session } from "../session";
import { back } from "./formats";
import { icon, opener, tool } from "./icons";

const KINDS: [BorderKind, string, string][] = [
  ["all", "All borders", "M2.5 2.5h11v11h-11zM8 2.5v11M2.5 8h11"],
  ["outer", "Outer borders", "M2.5 2.5h11v11h-11z"],
  ["inner", "Inner borders", "M8 2.5v11M2.5 8h11"],
  ["none", "No borders", ""],
  ["top", "Top border", "M2.5 2.5h11"],
  ["bottom", "Bottom border", "M2.5 13.5h11"],
  ["left", "Left border", "M2.5 2.5v11"],
  ["right", "Right border", "M13.5 2.5v11"],
];
export function Borders({ s }: { s: Session }) {
  const [w, setW] = useState<Edge["w"]>("thin");
  const [color, setColor] = useState<string>();
  const draw = (kind: BorderKind) => {
    const edge = kind === "none" ? null : { w, ...(color && { c: color }) };
    s.book.edit(() => {
      for (const b of s.sel.areas) border(s.book, s.sheet, b, kind, edge);
    });
  };
  return (
    <Popover>
      <Tooltip label="Borders">
        <PopoverTrigger aria-label="Borders" className={opener}>
          <Grid2x2 {...icon} />
          <ChevronDown size={10} strokeWidth={1.5} aria-hidden />
        </PopoverTrigger>
      </Tooltip>
      <PopoverContent
        className="w-auto p-2"
        aria-label="Borders"
        onCloseAutoFocus={(e) => back(e, s)}
      >
        <div className="grid grid-cols-4 gap-1">
          {KINDS.map(([kind, label, d]) => (
            <button
              key={kind}
              type="button"
              aria-label={label}
              title={label}
              onClick={() => draw(kind)}
              className={tool}
            >
              <svg
                viewBox="0 0 16 16"
                width={16}
                height={16}
                aria-hidden
                fill="none"
                stroke="currentColor"
              >
                <path
                  d="M2.5 2.5h11v11h-11zM8 2.5v11M2.5 8h11"
                  strokeDasharray="1 1.4"
                  opacity={0.35}
                />
                <path d={d} strokeWidth={1.5} />
              </svg>
            </button>
          ))}
        </div>
        <SegmentedControl
          label="Line"
          className="mt-2 w-full *:flex-1"
          value={w}
          onChange={setW}
          items={[
            { value: "thin", label: "Thin" },
            { value: "medium", label: "Thick" },
            { value: "dotted", label: "Dots" },
          ]}
        />
        <label className="relative mt-2 flex h-7 items-center gap-2 rounded-sm px-2 focus-within:outline-2 focus-within:outline-ring hover:bg-surface-hover">
          <span
            aria-hidden
            className="size-4 rounded-xs border border-border-strong"
            style={{ background: color ?? "var(--fg)" }}
          />
          Colour of the line
          <input
            type="color"
            aria-label="Colour of the line"
            onChange={(e) => setColor(e.target.value)}
            className="absolute inset-0 size-full cursor-default opacity-0"
          />
        </label>
      </PopoverContent>
    </Popover>
  );
}
