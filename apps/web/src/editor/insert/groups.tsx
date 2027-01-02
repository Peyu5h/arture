import { type Collection, type Entry, SHAPES, type ShapeCat } from "@arture/assets";
import { cn } from "@arture/ui";
import { useState } from "react";
import { Collections } from "./collections";
import type { Lib } from "./library";
import { Tile } from "./tile";

const WIDE = "Garlands and borders";
type Group = [title: string, cats: ShapeCat[], uses?: string[]];
// our drawings by their use, then the plain shapes of the same kind
const GROUPS: Group[] = [
  ["Basic shapes", ["basic"]],
  ["Corners", [], ["corner decoration"]],
  [WIDE, [], ["border or garland"]],
  ["Wreaths", [], ["wreath around words"]],
  ["Frames", ["frame"], ["frame", "holder for pictures"]],
  ["Ribbons and labels", ["badge"], ["label behind words"]],
  ["Scenes", [], ["background scene"]],
  ["Textures and patterns", ["pattern"], ["background texture"]],
  ["Party", [], ["party decoration"]],
  ["Drawings", [], ["spot illustration"]],
  ["Abstract", ["abstract"]],
  ["Organic", ["organic"]],
  ["Brush strokes", ["brush"]],
  ["Paper", ["paper"]],
  ["Arrows", ["arrow"]],
  ["Callouts", ["callout"]],
  ["Doodles and lines", ["decoration"]],
  ["Dividers", ["divider"]],
  ["Ornaments", ["ornament"]],
  ["Nature", ["nature"]],
];
const CAT = new Map(SHAPES.map((s) => [s.name, s.cat]));
const APART = new Set(["arture", "doodles", "game-icons"]);
const FOLDED = 8;

// the elements tab with nothing typed: two rows of every kind, then illustrations without end
export function ShapeGroups({
  hits,
  shown,
  lib,
  onOpen,
  onPick,
}: {
  hits: readonly Entry[];
  shown: number;
  lib: Lib;
  onOpen: (c: Collection) => void;
  onPick: (e: Entry) => void;
}) {
  const [open, setOpen] = useState<string[]>([]);
  const groups: [string, readonly Entry[]][] = GROUPS.map(([title, cats, uses = []]) => [
    title,
    [
      ...hits.filter((e) => e.set === "arture" && uses.includes(e.use)),
      ...hits.filter((e) => e.kind === "shape" && cats.includes(CAT.get(e.name)!)),
    ],
  ]);
  groups.splice(1, 0, ["People", hits.filter((e) => e.set === "doodles")]);
  groups.splice(12, 0, ["Silhouettes", hits.filter((e) => e.set === "game-icons")]);
  const rest = hits
    .filter((e) => e.kind !== "shape" && !e.photo && !APART.has(e.set))
    .slice(0, shown);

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
      <div className={cn("grid gap-1", title === WIDE ? "grid-cols-2" : "grid-cols-4")}>
        {list.map((e) => (
          <Tile
            key={e.id}
            e={e}
            set={lib.sets.get(e.set)}
            big
            wide={title === WIDE}
            onPick={onPick}
          />
        ))}
      </div>
    </section>
  );

  return (
    <>
      <Collections lib={lib} onOpen={onOpen} />
      {groups.map(
        ([title, list]) =>
          list.length > 0 &&
          section(title, open.includes(title) ? list : list.slice(0, FOLDED), list.length),
      )}
      {rest.length > 0 && section("Illustrations", rest, 0)}
    </>
  );
}
