import type { Comment } from "@arture/pdf/write";
import type { Node, NodeOf } from "@arture/schema";
import type { PageNode, PdfSession } from "../session";

// a sheet with something written about a place on the page. what it says is its name
export const NOTE = "note";
export const YELLOW = "#ffd84d";
const SIDE = 20;
const INK = "#3d3000";
const SHAPE =
  "M3 1H17Q19 1 19 3V13Q19 15 17 15H9L4.5 19V15H3Q1 15 1 13V3Q1 1 3 1ZM5 5.5H15M5 10H12";

export type Note = NodeOf<"path"> & { role: typeof NOTE };
export const isNote = (n: Node | undefined): n is Note => n?.type === "path" && n.role === NOTE;
const solid = (color: string) => ({ t: "solid", color });

export const noteOp = (page: PageNode, x: number, y: number, text: string, id = "tmp_new") => ({
  op: "create",
  id,
  type: "path",
  parentId: page.id,
  props: {
    name: text,
    role: NOTE,
    x: Math.max(0, Math.min(page.w - SIDE, Math.round(x))),
    y: Math.max(0, Math.min(page.h - SIDE, Math.round(y))),
    w: SIDE,
    h: SIDE,
    viewBox: [SIDE, SIDE],
    d: SHAPE,
    fills: [solid(YELLOW)],
    strokes: [{ paint: solid(INK), width: 1, align: "center" }],
  },
});

export function addNote(s: PdfSession, x: number, y: number) {
  const { page, vp } = s;
  const id = page && vp?.apply("Add a note", [noteOp(page, x, y, "")]).ids.tmp_new;
  if (!id) return;
  s.use("select");
  s.engine.select([id]);
}

export const notesOn = (s: PdfSession, page: string): Note[] =>
  s.engine.store.childIds(page).flatMap((id) => {
    const n = s.engine.store.get(id);
    return isNote(n) ? n : [];
  });

export const colorOf = ({ fills: [fill] }: Note) => (fill?.t === "solid" ? fill.color : YELLOW);
const parts = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255);

// for the file. an empty one says nothing to anybody
export const commentsOn = (s: PdfSession, page: string): Comment[] =>
  notesOn(s, page).flatMap((n) =>
    n.visible && n.name?.trim() ? { text: n.name, x: n.x, y: n.y, color: parts(colorOf(n)) } : [],
  );
