import { type Cell, rectOf } from "@arture/sheet";
import { ARROWS } from "./keys";
import type { Session } from "./session";

// the keys while something is typed; true when it took one
export function onFieldKey(s: Session, e: KeyboardEvent): boolean {
  const { editing } = s;
  const o = editing.open;
  if (!o || e.isComposing) return false;
  const { help } = editing;
  const list = help && "list" in help ? help.list : null;
  const arrow = ARROWS[e.key];
  if (list && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
    editing.pick = (editing.pick + arrow![0] + list.length) % list.length;
    s.typed();
    return true;
  }
  if (list && e.key === "Tab") {
    editing.accept(list[editing.pick]!);
    return true;
  }
  if (e.key === "Enter" || e.key === "Tab") {
    // a new line inside the cell
    if (e.key === "Enter" && e.altKey) {
      const text = `${o.text.slice(0, o.from)}\n${o.text.slice(o.to)}`;
      editing.type(text, o.from + 1);
      editing.moved++;
      s.typed();
      return true;
    }
    const all = e.key === "Enter" && (e.metaKey || e.ctrlKey);
    editing.finish(all);
    s.focus();
    if (!all) s.leave(e.key === "Enter", e.shiftKey ? -1 : 1);
    return true;
  }
  if (e.key === "Escape") {
    editing.drop();
    s.focus();
    return true;
  }
  if (e.key === "F4") {
    editing.fix();
    return true;
  }
  if (e.key === "F2") {
    o.over = !o.over;
    return true;
  }
  if (!arrow || e.metaKey || e.ctrlKey || e.altKey) return false;
  if (editing.pointing && (o.over || o.point)) {
    const { sheet } = s;
    const old = o.point ?? { at: o.at, head: o.at };
    const move = ({ r, c }: Cell) => ({
      r: arrow[0] ? sheet.rowTrack.next(r, arrow[0] as 1) : r,
      c: arrow[1] ? sheet.colTrack.next(c, arrow[1] as 1) : c,
    });
    const head = move(old.head);
    const at = e.shiftKey ? old.at : head;
    editing.point(at, head, s.whole(rectOf(at, head)));
    s.reveal(head);
    return true;
  }
  if (!o.over || o.where === "bar") return false;
  editing.finish();
  const { rowTrack, colTrack } = s.sheet;
  s.go({
    r: arrow[0] ? rowTrack.next(o.at.r, arrow[0] as 1) : o.at.r,
    c: arrow[1] ? colTrack.next(o.at.c, arrow[1] as 1) : o.at.c,
  });
  return true;
}
