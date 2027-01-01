import type { Node } from "@arture/schema";
import { isNote } from "./note/note";
import type { PageNode, PdfSession } from "./session";
import type { Source } from "./sheets";
import { keepWidth } from "./view";

type New = { w: number; h: number; source?: Source };

const fixed = { rotation: 0, opacity: 1, visible: true, locked: false } as const;
const sized = { sizingW: "fixed", sizingH: "fixed" } as const;

// adds pages after another one, or at the end, as one step. the first of them is opened
export function addPages(s: PdfSession, pages: readonly New[], after = s.pages.at(-1)?.id) {
  const { engine } = s;
  const made: string[] = [];
  engine.transact(() => {
    let before = after;
    for (const { w, h, source } of pages) {
      const id = engine.newId();
      engine.writeNode({
        ...fixed,
        ...sized,
        x: 0,
        y: 0,
        w,
        h,
        id,
        type: "page",
        parentId: null,
        index: engine.indexFor(null, before ? { after: before } : "last"),
        background: "#ffffff",
        ...(source && { source }),
      } as Node);
      made.push(id);
      before = id;
    }
  });
  if (made[0]) s.vp?.setPage(made[0]);
  return made;
}

const middle = (n: { x: number; y: number; w: number; h: number }) => [
  n.x + n.w / 2,
  n.y + n.h / 2,
];

// a quarter turn to the right or to the left, with everything on the page
export function turnPages(s: PdfSession, ids: Iterable<string>, by: 90 | -90) {
  const { engine } = s;
  const ops = [...ids].flatMap((id) => {
    const page = engine.store.get(id) as PageNode | undefined;
    if (!page) return [];
    const { source, w, h } = page;
    const turn = source && (((source.turn + by + 360) % 360) as Source["turn"]);
    const [t, r, b, l] = source?.off ?? [0, 0, 0, 0];
    const off = source?.off && { off: by > 0 ? [l, t, r, b] : [r, b, l, t] };
    const props = { w: h, h: w, ...(source && { source: { ...source, turn, ...off } }) };
    const things = engine.store.childIds(id).map((child) => {
      const n = engine.store.get(child)!;
      const [x, y] = middle(n) as [number, number];
      const [cx, cy] = by > 0 ? [h - y, x] : [y, w - x];
      // a note stays upright, as other readers show it
      const rotation = isNote(n) ? 0 : (((n.rotation + by) % 360) + 360) % 360;
      return { op: "update", id: child, props: { x: cx - n.w / 2, y: cy - n.h / 2, rotation } };
    });
    return [{ op: "update", id, props }, ...things];
  });
  s.vp?.apply("Turn page", ops);
  if (s.vp) keepWidth(s.vp);
}

export function copyPages(s: PdfSession, ids: readonly string[]) {
  let after = ids.at(-1);
  const made: string[] = [];
  s.engine.transact(() => {
    for (const id of ids) {
      after = s.engine.duplicatePage(id, after) ?? after;
      if (after) made.push(after);
    }
  });
  s.choose(made);
  if (made[0]) s.vp?.setPage(made[0]);
}

// a file keeps one page
export function removePages(s: PdfSession, ids: readonly string[]) {
  const all = s.pages.map((p) => p.id);
  const gone = all.filter((id) => ids.includes(id)).slice(0, all.length - 1);
  const last = all.indexOf(gone.at(-1) ?? "");
  const stays = (id: string) => !gone.includes(id);
  const next = all.slice(last + 1).find(stays) ?? all.findLast(stays);
  if (!gone.length || !next) return;
  if (gone.includes(s.vp?.pageId ?? "")) s.vp?.setPage(next);
  s.engine.transact(() => {
    for (const id of gone) s.engine.removeNode(id);
  });
  s.choose([]);
}

// one place on or back. false at the ends
export function canShift({ pages }: PdfSession, ids: readonly string[], by: 1 | -1) {
  const edge =
    by > 0 ? pages.findLast((p) => ids.includes(p.id)) : pages.find((p) => ids.includes(p.id));
  return !!edge && edge !== pages.at(by > 0 ? -1 : 0);
}
export function shiftPages(s: PdfSession, ids: readonly string[], by: 1 | -1) {
  if (!canShift(s, ids, by)) return;
  const all = s.pages.map((p) => p.id);
  const at = all.map((id) => ids.includes(id));
  movePages(s, ids, all[by > 0 ? at.lastIndexOf(true) + 2 : at.indexOf(true) - 1] ?? null);
}

// puts pages before another one, or at the end, in the order they have
export function movePages(s: PdfSession, ids: readonly string[], before: string | null) {
  const all = s.pages.map((p) => p.id);
  const moved = all.filter((id) => ids.includes(id));
  const rest = all.filter((id) => !ids.includes(id));
  const at = before ? rest.indexOf(before) : rest.length;
  if (at < 0) return;
  const next = [...rest.slice(0, at), ...moved, ...rest.slice(at)];
  if (next.every((id, i) => id === all[i])) return;
  const { engine } = s;
  engine.transact(() => {
    let after = rest[at - 1];
    for (const id of moved) {
      const place = after ? { after } : rest[0] ? { before: rest[0] } : "last";
      engine.patchNode(id, { index: engine.indexFor(null, place) });
      after = id;
    }
  });
}
