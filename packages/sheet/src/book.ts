import * as Y from "yjs";
import { COLS, ROWS } from "./a1";
import type { Places } from "./formula";
import { isBroad, Sheet } from "./sheet";

export const LOCAL = "local";
export const newId = () => Math.random().toString(36).slice(2, 8).padEnd(6, "0");
const MAPS = [
  "cells",
  "looks",
  "sizes",
  "hide",
  "merges",
  "charts",
  "tables",
  "rules",
  "checks",
  "notes",
] as const;
// what has to be worked out again when a part of a sheet changes
const STALE: Record<string, string[]> = {
  sizes: ["rowTrack", "colTrack"],
  hide: ["rowTrack", "colTrack"],
  filter: ["filter", "filteredOut", "rowTrack"],
  merges: ["merges"],
  tables: ["tables"],
  charts: ["charts"],
  rules: ["rules", "tallies"],
  checks: ["checks"],
  notes: ["notes"],
};

export type Change = {
  sheet: string;
  // cells, looks, rows, cols, ... or sheet for one that came, went or was renamed
  part: string;
  // the entries of the cell map that changed
  keys?: string[];
};

// a workbook: its sheets, one way in for every change, and the steps back
export class Book implements Places {
  readonly history: Y.UndoManager;
  readonly root: Y.Map<Y.Map<unknown>>;
  private open = new Map<string, Sheet>();
  private last: string | undefined;
  private inside = false;
  private listeners = new Set<(changes: Change[]) => void>();

  constructor(
    readonly doc = new Y.Doc(),
    private size = { rows: ROWS, cols: COLS },
  ) {
    this.root = doc.getMap("sheets");
    this.history = new Y.UndoManager(this.root, {
      trackedOrigins: new Set([LOCAL]),
      captureTimeout: 0,
    });
    this.history.on("stack-item-popped", () => {
      this.last = undefined;
    });
    this.root.observeDeep((events) => this.heard(events));
  }

  onChange(l: (changes: Change[]) => void) {
    this.listeners.add(l);
    return () => void this.listeners.delete(l);
  }

  // everything in it is one step back; so are edits in a row that go by the same name
  edit<T>(fn: () => T, as?: string): T {
    // a part of an edit that is under way goes by the name of the whole
    if (this.inside) return fn();
    const joins = as !== undefined && as === this.last;
    this.history.captureTimeout = joins ? Number.POSITIVE_INFINITY : 0;
    this.inside = true;
    try {
      return this.doc.transact(fn, LOCAL);
    } finally {
      this.inside = false;
      this.last = as;
    }
  }

  get sheets(): Sheet[] {
    return [...this.root.keys()]
      .map((id) => this.sheet(id)!)
      .sort((a, b) => a.order - b.order || (a.id < b.id ? -1 : 1));
  }
  sheet(id: string): Sheet | undefined {
    const y = this.root.get(id);
    if (!y) return undefined;
    let s = this.open.get(id);
    // a sheet brought back by a step back is a new map
    if (s?.y !== y) {
      s = new Sheet(id, y, this, this.size);
      this.open.set(id, s);
    }
    return s;
  }
  axes = (id: string) => this.sheet(id);
  idOf(name: string) {
    return this.sheets.find((s) => s.name.toLowerCase() === name.toLowerCase())?.id;
  }
  nameOf(id: string) {
    return this.root.get(id)?.get("name") as string | undefined;
  }

  // under a name nobody else has
  freeName(wanted = "Sheet"): string {
    const base =
      wanted
        .replace(/[[\]*?/\\:]/g, " ")
        .trim()
        .slice(0, 31) || "Sheet";
    if (wanted !== "Sheet" && !this.idOf(base)) return base;
    for (let n = wanted === "Sheet" ? 1 : 2; ; n++) {
      const name = wanted === "Sheet" ? `Sheet${n}` : `${base.slice(0, 27)} ${n}`;
      if (!this.idOf(name)) return name;
    }
  }

  addSheet(name?: string, after?: Sheet): string {
    const id = newId();
    const all = this.sheets;
    const next = after && all[all.indexOf(after) + 1];
    const order = !after
      ? (all.at(-1)?.order ?? 0) + 1
      : next
        ? (after.order + next.order) / 2
        : after.order + 1;
    this.edit(() => {
      const y = new Y.Map<unknown>();
      y.set("name", this.freeName(name));
      y.set("order", order);
      for (const m of MAPS) y.set(m, new Y.Map());
      for (const a of ["rows", "cols"]) y.set(a, new Y.Array());
      this.root.set(id, y);
    });
    return id;
  }

  private heard(events: Y.YEvent<Y.AbstractType<unknown>>[]) {
    const changes: Change[] = [];
    for (const e of events) {
      const [sheet, part] = e.path as [string?, string?];
      if (!sheet) {
        for (const id of e.keys.keys()) changes.push({ sheet: id, part: "sheet" });
        continue;
      }
      const s = this.sheet(sheet);
      if (!s) continue;
      if (part === "rows" || part === "cols") {
        s.forget();
        changes.push({ sheet, part });
      } else if (part === "cells" || part === "looks") {
        const keys = [...e.keys.keys()];
        if (part === "cells") {
          this.saw(s, keys);
          s.forget("tallies");
        } else if (keys.some(isBroad)) s.forget("broad");
        changes.push({ sheet, part, keys });
      } else
        for (const p of part ? [part] : (e as Y.YMapEvent<unknown>).keysChanged) {
          s.forget(...(STALE[p] ?? []));
          changes.push({
            sheet,
            part: p === "name" || p === "order" || p === "hidden" ? "sheet" : p,
          });
        }
    }
    for (const l of this.listeners) l(changes);
  }

  // more cells only widen what is in use; when some went it is measured again
  private saw(s: Sheet, keys: string[]) {
    if (keys.length > 2000 || keys.some((k) => s.cells.map.get(k) == null)) return s.forget("used");
    const { used } = s;
    for (const k of keys)
      s.cells.cellsOf(
        k,
        (row, col) => s.cells.get(row, col) !== undefined && s.see(used, row, col),
      );
  }
}
