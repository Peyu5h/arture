import { type Entry, SHAPES, type ShapeCat } from "@arture/assets";
import { useState } from "react";
import { Tile } from "./tile";

const GROUPS: [ShapeCat, string][] = [
  ["basic", "Basic shapes"],
  ["abstract", "Abstract"],
  ["organic", "Organic"],
  ["brush", "Brush strokes"],
  ["paper", "Paper"],
  ["badge", "Badges and labels"],
  ["frame", "Frames"],
  ["arrow", "Arrows"],
  ["callout", "Callouts"],
  ["decoration", "Doodles and lines"],
  ["pattern", "Patterns"],
  ["divider", "Dividers"],
  ["ornament", "Ornaments"],
  ["nature", "Nature"],
];
const CAT = new Map(SHAPES.map((s) => [s.name, s.cat]));
const FOLDED = 8;

// the elements tab with nothing typed: two rows of every kind, then illustrations without end
export function ShapeGroups({
  hits,
  shown,
  vb,
  onPick,
}: {
  hits: readonly Entry[];
  shown: number;
  vb: (e: Entry) => number;
  onPick: (e: Entry) => void;
}) {
  const [open, setOpen] = useState<string[]>([]);
  const groups: [string, readonly Entry[]][] = GROUPS.map(([cat, title]) => [
    title,
    hits.filter((e) => e.kind === "shape" && CAT.get(e.name) === cat),
  ]);
  groups.splice(1, 0, ["People", hits.filter((e) => e.set === "doodles")]);
  const rest = hits.filter((e) => e.kind !== "shape" && e.set !== "doodles").slice(0, shown);

  const section = (title: string, list: readonly Entry[], total = list.length) => (
    <section key={title} aria-label={title} className="pb-4">
      <div className="flex items-center justify-between px-2 pb-1 text-fg-subtle text-xs">
        <h3>{title}</h3>
        {total > FOLDED && (
          <button
            type="button"
            aria-expanded={open.includes(title)}
            aria-label={`${open.includes(title) ? "Fewer" : `All ${total}`} ${title.toLowerCase()}`}
            onClick={() =>
              setOpen((o) => (o.includes(title) ? o.filter((t) => t !== title) : [...o, title]))
            }
            className="rounded-xs px-1 transition-colors duration-(--duration-fast) hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
          >
            {open.includes(title) ? "Fewer" : `All ${total}`}
          </button>
        )}
      </div>
      <div className="grid grid-cols-4 gap-1">
        {list.map((e) => (
          <Tile key={e.id} e={e} vb={vb(e)} big onPick={onPick} />
        ))}
      </div>
    </section>
  );

  return (
    <>
      {groups.map(
        ([title, list]) =>
          list.length > 0 &&
          section(title, open.includes(title) ? list : list.slice(0, FOLDED), list.length),
      )}
      {rest.length > 0 && section("Illustrations", rest, 0)}
    </>
  );
}
