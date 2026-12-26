"use client";

import type { Node } from "@arture/schema";
import { cn, NumberField } from "@arture/ui";
import { ChevronRight } from "lucide-react";
import { type ReactNode, useEffect, useId, useState } from "react";
import { DragInput } from "./slider";

export function Section({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="border-border border-b p-3">
      {title && <h3 className="mb-2 font-medium text-xs">{title}</h3>}
      <div className="space-y-2">{children}</div>
    </section>
  );
}

const MORE = "arture:more";
// what is needed now and then. opened once it stays open, on this device
export function More({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(localStorage.getItem(MORE) === "open"), []);
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          localStorage.setItem(MORE, open ? "closed" : "open");
          setOpen(!open);
        }}
        className="flex h-9 w-full items-center gap-1 border-border border-b px-3 text-fg-muted text-xs hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 active:bg-surface-active"
      >
        More
        <ChevronRight
          size={12}
          strokeWidth={1.5}
          className={cn("transition-transform duration-(--duration-fast)", open && "rotate-90")}
        />
      </button>
      {open && children}
    </>
  );
}

export function Geometry({
  node,
  onCommit,
  sizeOnly,
}: {
  node: Node;
  onCommit: (p: Record<string, number>) => void;
  sizeOnly?: boolean;
}) {
  return (
    <div className="grid grid-cols-2 gap-1">
      {!sizeOnly && <NumberField label="X" value={node.x} onCommit={(x) => onCommit({ x })} />}
      {!sizeOnly && <NumberField label="Y" value={node.y} onCommit={(y) => onCommit({ y })} />}
      <NumberField label="W" value={node.w} min={1} onCommit={(w) => onCommit({ w })} />
      <NumberField label="H" value={node.h} min={1} onCommit={(h) => onCommit({ h })} />
    </div>
  );
}

export function ColorRow({
  label,
  value,
  onMove,
  onCommit,
}: {
  label: string;
  value: string;
  // shows a colour on the canvas while it is looked for
  onMove?: (c: string) => void;
  onCommit: (c: string) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const at = (draft ?? value).slice(0, 7);
  const id = useId();
  return (
    <label
      htmlFor={id}
      className="relative flex h-7 items-center gap-2 rounded-sm px-1 hover:bg-surface-hover focus-within:ring-1 focus-within:ring-ring"
    >
      <span
        aria-hidden
        className="size-4 rounded-xs ring-1 ring-fg/20"
        style={{ background: at }}
      />
      <DragInput
        id={id}
        type="color"
        value={at}
        onMove={(c) => {
          setDraft(c);
          onMove?.(c);
        }}
        onDone={(c) => {
          setDraft(null);
          onCommit(c);
        }}
        className="absolute inset-0 size-full cursor-default opacity-0"
        aria-label={label}
      />
      <span className="font-mono text-fg-muted text-xs uppercase">{at}</span>
    </label>
  );
}
