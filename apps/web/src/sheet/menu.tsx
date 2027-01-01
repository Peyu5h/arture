import { colName, freeze, type Rect } from "@arture/sheet";
import { ContextMenuContent, ContextMenuItem, ContextMenuSeparator } from "@arture/ui";
import { keyLabel } from "@/editor/key-label";
import { add, drop, erase, eraseLooks, hideChosen, sortBy } from "./actions";
import { back } from "./bar/formats";
import { copyChosen, pasteFrom } from "./clipboard";
import { fitCols, fitRows } from "./fit";
import type { Session } from "./session";
import { useSteps } from "./use-session";

type Line = { label: string; keys?: string; run: () => void; danger?: boolean } | null;
const many = (n: number, one: string) => (n === 1 ? one : `${n} ${one}s`);

function lines(s: Session): Line[] {
  const { sheet, area: b } = s;
  const tall = b.r0 === 0 && b.r1 >= sheet.rows.count - 1;
  const wide = b.c0 === 0 && b.c1 >= sheet.cols.count - 1;
  const [h, w] = [b.r1 - b.r0 + 1, b.c1 - b.c0 + 1];
  const edit: Line[] = [
    { label: "Cut", keys: "Mod X", run: () => copyChosen(s, true) },
    { label: "Copy", keys: "Mod C", run: () => copyChosen(s) },
    { label: "Paste", keys: "Mod V", run: () => pasteFrom(s) },
    { label: "Paste values only", keys: "Mod Shift V", run: () => pasteFrom(s, true) },
    null,
  ];
  const clean: Line[] = [
    null,
    { label: "Clear contents", keys: "Del", run: () => erase(s) },
    { label: "Clear formatting", run: () => eraseLooks(s) },
  ];
  const rows: Line[] = [
    { label: `Insert ${many(h, "row")} above`, run: () => add(s, "rows") },
    { label: `Insert ${many(h, "row")} below`, run: () => add(s, "rows", true) },
    { label: `Delete ${many(h, "row")}`, run: () => drop(s, "rows"), danger: true },
  ];
  const cols: Line[] = [
    { label: `Insert ${many(w, "column")} left`, run: () => add(s, "cols") },
    { label: `Insert ${many(w, "column")} right`, run: () => add(s, "cols", true) },
    { label: `Delete ${many(w, "column")}`, run: () => drop(s, "cols"), danger: true },
  ];
  if (tall && wide) return [...edit.slice(0, -1), ...clean];
  if (tall)
    return [
      ...edit,
      ...cols,
      null,
      { label: "Sort A to Z", run: () => sortBy(s, false, b.c0) },
      { label: "Sort Z to A", run: () => sortBy(s, true, b.c0) },
      null,
      { label: `Hide ${many(w, "column")}`, run: () => hideChosen(s, "cols", true) },
      ...(hiddenIn(s, b, false)
        ? [{ label: "Show hidden columns", run: () => hideChosen(s, "cols", false) }]
        : []),
      { label: "Fit to contents", run: () => fitCols(s, b.c0) },
      {
        label: `Freeze up to column ${colName(b.c1)}`,
        run: () => freeze(s.book, sheet, "cols", b.c1 + 1),
      },
      ...clean,
    ];
  if (wide)
    return [
      ...edit,
      ...rows,
      null,
      { label: `Hide ${many(h, "row")}`, run: () => hideChosen(s, "rows", true) },
      ...(hiddenIn(s, b, true)
        ? [{ label: "Show hidden rows", run: () => hideChosen(s, "rows", false) }]
        : []),
      { label: "Fit to contents", run: () => fitRows(s, b.r0) },
      { label: `Freeze up to row ${b.r1 + 1}`, run: () => freeze(s.book, sheet, "rows", b.r1 + 1) },
      ...clean,
    ];
  const note: Line = { label: "Note or link", keys: "Shift F2", run: s.note };
  return [...edit, note, null, ...rows, null, ...cols, ...clean];
}
function hiddenIn(s: Session, b: Rect, rows: boolean): boolean {
  const { rowTrack, colTrack } = s.sheet;
  const track = rows ? rowTrack : colTrack;
  const [from, to] = rows ? [b.r0, b.r1] : [b.c0, b.c1];
  for (let i = from; i <= Math.min(to, from + 5000); i++) if (!track.sizeOf(i)) return true;
  return false;
}

export function GridMenu({ s }: { s: Session }) {
  useSteps(s);
  return (
    <ContextMenuContent className="w-60" onCloseAutoFocus={(e) => back(e, s)}>
      {lines(s).map((l, i) =>
        l ? (
          <ContextMenuItem
            key={l.label}
            shortcut={keyLabel(l.keys)}
            variant={l.danger ? "danger" : "default"}
            onSelect={l.run}
          >
            {l.label}
          </ContextMenuItem>
        ) : (
          <ContextMenuSeparator key={`line${i.toString()}`} />
        ),
      )}
    </ContextMenuContent>
  );
}
