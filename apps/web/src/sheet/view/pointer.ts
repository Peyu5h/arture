import { type Cell, type Rect, rectOf } from "@arture/sheet";
import { flip } from "../actions";
import { fitCols, fitRows } from "../fit";
import { carry, fillDown, full, pull, stretch } from "./drags";
import { follow, local as localTo } from "./follow";
import type { GridView } from "./grid";
import { type Hit, hit as hitIn } from "./hit";

export type Asked = { onFilter: (c: number) => void; onList: (c: Cell) => void };

// everything a mouse, a pen or a finger does on the grid
export function listen(view: GridView, { onFilter, onList }: Asked) {
  const { s, scroller } = view;
  const local = (e: MouseEvent) => localTo(view, e);
  const hit = (x: number, y: number) => hitIn(view, x, y);

  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    const [x, y] = local(e);
    if (x >= view.layout.w || y >= view.layout.h) return;
    const at = hit(x, y);
    // a finger scrolls; what it chooses is told by the click after it
    if (e.pointerType === "touch") return;
    e.preventDefault();
    choose(e, at);
  };
  const choose = (e: PointerEvent | MouseEvent, at: Hit) => {
    const { sheet, editing } = s;
    const more = e.metaKey || e.ctrlKey;
    const cell = "cell" in at ? at.cell : null;
    const drag = e.type === "pointerdown" ? (e as PointerEvent) : null;
    if (cell && editing.pointing) return point(drag, cell);
    const were = editing.open;
    if (!editing.pointing) editing.finish();
    if (were) s.focus();
    if (at.on === "filter") return onFilter(at.c);
    if (at.on === "tick" || at.on === "list") {
      s.go(at.cell);
      if (at.on === "list") onList(at.cell);
      else flip(s);
      return;
    }
    if (at.on === "handle") return drag && pull(view, drag);
    if (at.on === "all") {
      const { rows, cols } = sheet;
      return s.select([{ r0: 0, c0: 0, r1: rows.count - 1, c1: cols.count - 1 }], s.sel.at);
    }
    if (at.on !== "cell") return head(e, at, more);
    s.focus();
    const { areas } = s.sel;
    if (e.shiftKey) s.go(at.cell, true);
    else if (more) s.select([...areas, s.whole(rectOf(at.cell))], at.cell);
    else s.go(at.cell);
    if (!drag) return;
    let last = at.cell;
    follow(
      view,
      drag,
      (px, py) => {
        const to = view.layout.cell(px, py);
        if (to.r === last.r && to.c === last.c) return;
        last = to;
        const { at: from, areas: now } = s.sel;
        s.select([...now.slice(0, -1), s.whole(rectOf(from, to))], from, to);
      },
      () => {},
    );
  };

  // writes the area into the formula that is being typed
  const point = (e: PointerEvent | null, from: Cell) => {
    const put = (to: Cell) => s.editing.point(from, to, s.whole(rectOf(from, to)));
    put(from);
    if (e)
      follow(
        view,
        e,
        (x, y) => put(view.layout.cell(x, y)),
        () => {},
      );
  };

  // the whole sheet cannot be carried anywhere
  const whole = (b: Rect) => {
    const { rows, cols } = s.sheet;
    return b.r0 === 0 && b.r1 >= rows.count - 1 && b.c0 === 0 && b.c1 >= cols.count - 1;
  };
  const head = (
    e: PointerEvent | MouseEvent,
    at: Extract<Hit, { on: "cols" | "rows" }>,
    more: boolean,
  ) => {
    const { sheet } = s;
    const across = at.on === "cols";
    const drag = e.type === "pointerdown" ? (e as PointerEvent) : null;
    const cell = across ? { r: 0, c: at.i } : { r: at.i, c: 0 };
    s.focus();
    if (at.edge !== null && drag) return stretch(view, drag, across, at.edge);
    const [k0, k1] = across ? (["c0", "c1"] as const) : (["r0", "r1"] as const);
    const chosen = s.sel.areas.find(
      (b) => (across ? b.r1 - b.r0 : b.c1 - b.c0) > 16_000 && at.i >= b[k0] && at.i <= b[k1],
    );
    if (chosen && drag && !more && !e.shiftKey && !whole(chosen))
      return carry(view, drag, across, chosen, at.i);
    const from = e.shiftKey ? (across ? s.sel.at.c : s.sel.at.r) : at.i;
    const others = more ? s.sel.areas : [];
    s.select(
      [...others, full(sheet, from, at.i, across)],
      across ? { r: 0, c: from } : { r: from, c: 0 },
      cell,
    );
    if (!drag) return;
    follow(
      view,
      drag,
      (x, y) => {
        const to = view.layout.cell(x, y);
        s.select([...others, full(sheet, from, across ? to.c : to.r, across)], s.sel.at, to);
      },
      () => {},
    );
  };

  const twice = (e: MouseEvent) => {
    const at = hit(...local(e));
    if (at.on === "handle") return fillDown(s);
    if (at.on === "cell") return s.editing.open || touch ? undefined : s.editing.begin("cell");
    if ((at.on === "cols" || at.on === "rows") && at.edge !== null) {
      if (at.on === "cols") fitCols(s, at.edge);
      else fitRows(s, at.edge);
    }
  };

  let touch = false;
  let tapped = false;
  const pressed = (e: PointerEvent) => {
    touch = e.pointerType === "touch";
    down(e);
  };
  // a second tap on a cell types into it
  const clicked = (e: MouseEvent) => {
    if (!touch) return;
    const at = hit(...local(e));
    const { r, c } = s.sel.at;
    const again = at.on === "cell" && at.cell.r === r && at.cell.c === c && !s.editing.open;
    if (!again || s.sel.areas.length > 1 || !tapped) {
      tapped = true;
      return choose(e, at);
    }
    s.editing.begin("cell");
    s.focus();
  };

  const hover = (e: PointerEvent) => {
    if (e.buttons) return;
    const [x, y] = local(e);
    if (x >= view.layout.w || y >= view.layout.h) return;
    const at = hit(x, y);
    scroller.style.cursor =
      at.on === "cell"
        ? "cell"
        : at.on === "handle"
          ? "crosshair"
          : at.on === "filter" || at.on === "tick" || at.on === "list"
            ? "pointer"
            : at.on !== "all" && at.edge !== null
              ? at.on === "cols"
                ? "col-resize"
                : "row-resize"
              : "default";
  };

  // the menu is about what is under it, which is chosen first
  const menu = (e: MouseEvent) => {
    const at = hit(...local(e));
    const { r, c } = view.layout.cell(...local(e));
    if (at.on === "all") return;
    if (at.on === "cols" ? s.has(500_000, c) : at.on === "rows" ? s.has(r, 16_000) : s.has(r, c))
      return;
    choose(
      new MouseEvent("click"),
      at.on === "cols" || at.on === "rows" ? { ...at, edge: null } : { on: "cell", cell: { r, c } },
    );
  };

  scroller.addEventListener("pointerdown", pressed);
  scroller.addEventListener("pointermove", hover);
  scroller.addEventListener("click", clicked);
  scroller.addEventListener("dblclick", twice);
  scroller.addEventListener("contextmenu", menu);
  return () => {
    scroller.removeEventListener("pointerdown", pressed);
    scroller.removeEventListener("pointermove", hover);
    scroller.removeEventListener("click", clicked);
    scroller.removeEventListener("dblclick", twice);
    scroller.removeEventListener("contextmenu", menu);
  };
}
