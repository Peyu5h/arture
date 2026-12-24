import { type Entry, SHAPES, type ShapeCat } from "@arture/assets";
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

// the elements tab with nothing typed: shapes by kind, then illustrations
export function ShapeGroups({
  hits,
  vb,
  onPick,
}: {
  hits: readonly Entry[];
  vb: (e: Entry) => number;
  onPick: (e: Entry) => void;
}) {
  const rest = hits.filter((e) => e.kind !== "shape");
  const groups: [string, readonly Entry[]][] = [
    ...GROUPS.map(
      ([cat, title]) =>
        [title, hits.filter((e) => e.kind === "shape" && CAT.get(e.name) === cat)] as [
          string,
          Entry[],
        ],
    ),
    ["Illustrations", rest],
  ];
  return groups
    .filter(([, list]) => list.length)
    .map(([title, list]) => (
      <section key={title} aria-label={title} className="pb-3">
        <h3 className="px-1 pb-1.5 text-fg-subtle text-xs">{title}</h3>
        <div className="grid grid-cols-4 gap-1">
          {list.map((e) => (
            <Tile key={e.id} e={e} vb={vb(e)} big onPick={onPick} />
          ))}
        </div>
      </section>
    ));
}
