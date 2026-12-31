import { outline, ReadSheet, readPart, resultsOf } from "@arture/ai-client/sheet";
import { applyBatch, type Rect, type Sheet } from "@arture/sheet";
import { widen } from "../fit";
import type { Session } from "../session";

const across = (b: Rect) => Array.from({ length: b.c1 - b.c0 + 1 }, (_, i) => b.c0 + i);
const fail = (error: string) => ({ ok: false as const, error });

export function told(s: Session) {
  // what is being typed is a part of the sheet once somebody turns to ask
  s.editing.finish();
  return outline(s.book, { sheet: s.sheet.id, chosen: s.area });
}

// runs a tool of the agent on the open workbook. home is the sheet that was open when it was asked,
// which is meant when no other is named
export async function perform(s: Session, tool: string, input: unknown, home: string) {
  const named = { sheet: s.book.nameOf(home) ?? s.sheet.name, ...(input as object) };
  if (tool === "read_sheet") {
    const q = ReadSheet.safeParse(named);
    return q.success ? readPart(s.book, q.data.sheet, q.data.at) : fail(q.error.message);
  }
  if (tool !== "edit_sheet") return fail(`there is no tool "${tool}"`);
  // what it sorts by may still be on its way
  await s.calc.idle();
  const as = `ask ${crypto.randomUUID()}`;
  const done = applyBatch(s.book, named, as);
  if (!done.ok) return done;
  const { written, areas, problem } = done;
  await s.calc.idle();
  const sheet = s.book.sheet(done.sheet);
  if (sheet) {
    // columns are as wide as what their formulas came to
    widen(s, sheet, [...new Set(areas.flatMap(across))], as);
    show(s, sheet, areas[0]);
  }
  return { ok: true as const, written, problem, ...resultsOf(s.book, done.sheet, areas) };
}

// goes to where something was written, unless somebody is typing
function show(s: Session, sheet: Sheet, at: Rect | undefined) {
  if (s.editing.open || sheet.hidden) return;
  s.open(sheet.id);
  if (at) s.go({ r: at.r0, c: at.c0 });
}
