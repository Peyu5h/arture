import { SHAPES, type Shape } from "@arture/assets";
import { cn } from "@arture/ui";

type Drawn = Pick<Shape, "name" | "d" | "tags"> & Partial<Shape>;
const BASIC: Drawn[] = [
  { name: "rectangle", d: "M4 14H96V86H4Z", tags: "box square" },
  { name: "ellipse", d: "M4 50a46 36 0 1 0 92 0a46 36 0 1 0-92 0Z", tags: "circle oval round" },
];
const ALL: Drawn[] = [...BASIC, ...SHAPES];
export const shapeOf = (name: string) => ALL.find((x) => x.name === name)!;

export const ShapePicture = ({ s, className }: { s: Drawn; className?: string }) => (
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

export function ShapeGrid({
  q,
  value,
  onPick,
  className,
}: {
  q: string;
  value?: string;
  onPick: (name: string) => void;
  className: string;
}) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const found = ALL.filter((x) => words.every((w) => `${x.name} ${x.tags}`.includes(w)));
  if (!found.length) return <p className="p-3 text-center text-fg-muted text-xs">No such shape.</p>;
  return (
    <ul className={cn("grid gap-1", className)}>
      {found.map((x) => (
        <li key={x.name}>
          <button
            type="button"
            aria-label={x.name}
            title={x.name}
            {...(value && { "aria-pressed": x.name === value })}
            onClick={() => onPick(x.name)}
            className="grid aspect-square w-full place-items-center rounded-sm p-2 hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring aria-pressed:bg-surface-active"
          >
            <ShapePicture s={x} className="size-full" />
          </button>
        </li>
      ))}
    </ul>
  );
}
