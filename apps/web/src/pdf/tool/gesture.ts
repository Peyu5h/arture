import { between, lineAt, type Point, type Reach } from "@arture/pdf";
import { changeLine } from "../change";
import type { PdfSession } from "../session";
import type { OwnTool } from "../tools";
import { held, hideOp, inkOp, lineOp, markOp, type WordTool } from "./shapes";

// a press that goes on until it is let go. what it shows meanwhile is drawn by paint.ts
export type Live =
  | { kind: "ink"; tool: "pen" | "highlight"; points: Point[] }
  | { kind: "line"; tool: "line" | "arrow"; from: Point; to: Point }
  | { kind: "box"; from: Point; to: Point }
  | { kind: "words"; tool: WordTool | null; from: Point };

export type Press = { p: Point; shift: boolean; scale: number };

export const isWordTool = (tool: OwnTool | null): tool is WordTool =>
  tool === "highlight" || tool === "underline" || tool === "strike";

export function start(s: PdfSession, tool: OwnTool, { p }: Press): Live | null {
  const drawn = tool === "pen" || (tool === "highlight" && !lineAt(s.near?.lines ?? [], p, 4));
  if (drawn) return { kind: "ink", tool, points: [p] };
  if (tool === "line" || tool === "arrow") return { kind: "line", tool, from: p, to: p };
  if (tool === "hide") return { kind: "box", from: p, to: p };
  if (isWordTool(tool)) return { kind: "words", tool, from: p };
  return null;
}

export function drag(s: PdfSession, live: Live, { p, shift, scale }: Press) {
  if (live.kind === "ink") {
    const last = live.points.at(-1)!;
    // points closer than the screen can show only make the file larger
    if (Math.hypot(p.x - last.x, p.y - last.y) * scale > 1.5) live.points.push(p);
  } else if (live.kind === "words") s.pick(between(s.near?.lines ?? [], live.from, p));
  else live.to = shift && live.kind === "line" ? held(live.from, p) : p;
}

function add(s: PdfSession, label: string, op: unknown, select: boolean) {
  const id = s.vp?.apply(label, [op]).ids.tmp_new;
  if (id && select) {
    s.use("select");
    s.engine.select([id]);
  }
}

// marks the words that are chosen, wherever they were chosen
export function markWords(s: PdfSession, tool: WordTool, reach: readonly Reach[]) {
  if (!reach.length || !s.page) return;
  add(s, "Mark text", markOp(s.page.id, tool, reach, s.inks[tool]), false);
  s.pick([]);
}

const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y) > 2;

export function finish(s: PdfSession, live: Live) {
  const page = s.page?.id;
  if (!page) return;
  if (live.kind === "ink")
    add(s, "Draw", inkOp(page, live.tool, live.points, s.inks[live.tool]), false);
  else if (live.kind === "words") {
    if (live.tool) markWords(s, live.tool, s.picked);
  } else if (!far(live.from, live.to)) return;
  else if (live.kind === "line")
    add(
      s,
      `Add ${live.tool}`,
      lineOp(page, live.tool, live.from, live.to, s.inks[live.tool]),
      true,
    );
  else add(s, "Hide for good", hideOp(page, live.from, live.to), true);
}

// a click with the text tool on a line of the page
export async function changeAt(s: PdfSession, p: Point) {
  const { page } = s;
  if (!page?.source) return;
  // the page may still be being read
  const { seen } = await s.words.page(page.source);
  const line = lineAt(seen, p, 2);
  if (line) await changeLine(s, page, line);
}
