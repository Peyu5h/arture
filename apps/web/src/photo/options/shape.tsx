import { SHAPES, type Shape } from "@arture/assets";
import { Button, cn, Input, Popover, PopoverContent, PopoverTrigger } from "@arture/ui";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import type { Session } from "../session";

type Drawn = Pick<Shape, "name" | "d" | "tags"> & Partial<Shape>;
const BASIC: Drawn[] = [
  { name: "rectangle", d: "M4 14H96V86H4Z", tags: "box square" },
  { name: "ellipse", d: "M4 50a46 36 0 1 0 92 0a46 36 0 1 0-92 0Z", tags: "circle oval round" },
];
const ALL: Drawn[] = [...BASIC, ...SHAPES];

const Picture = ({ s, className }: { s: Drawn; className?: string }) => (
  <svg viewBox="-4 -4 108 108" aria-hidden className={className}>
    <path
      d={s.d}
      fillRule={s.evenodd ? "evenodd" : "nonzero"}
      {...(s.stroke
        ? { fill: "none", stroke: "currentColor", strokeWidth: 4 }
        : { fill: "currentColor" })}
    />
  </svg>
);

export function ShapeOptions({ s }: { s: Session }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const now = ALL.find((x) => x.name === s.shape)!;
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const found = ALL.filter((x) => words.every((w) => `${x.name} ${x.tags}`.includes(w)));
  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button>
            <Picture s={now} />
            <span className="capitalize">{now.name}</span>
            <ChevronDown strokeWidth={1.5} aria-hidden />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-72 p-2" aria-label="Shapes">
          <Input
            aria-label="Search shapes"
            placeholder="Search shapes"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <ul className="mt-2 grid max-h-72 grid-cols-6 gap-1 overflow-y-auto">
            {found.map((x) => (
              <li key={x.name}>
                <button
                  type="button"
                  aria-label={x.name}
                  title={x.name}
                  aria-pressed={x.name === s.shape}
                  onClick={() => {
                    s.set("shape", x.name);
                    setOpen(false);
                  }}
                  className={cn(
                    "grid aspect-square w-full place-items-center rounded-sm p-2 hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring aria-pressed:bg-surface-active",
                  )}
                >
                  <Picture s={x} className="size-full" />
                </button>
              </li>
            ))}
          </ul>
          {!found.length && <p className="p-3 text-center text-fg-muted text-xs">No such shape.</p>}
        </PopoverContent>
      </Popover>
      <span className="px-1 text-fg-muted">Drag on the picture to draw it.</span>
    </>
  );
}
