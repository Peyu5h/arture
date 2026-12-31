import { type Book, cellName, isError, isFormula, type Rect, type Sheet } from "@arture/sheet";

const SHOWN = 40;
// what formulas came to where something was just written, and every one that went wrong
export function resultsOf(book: Book, id: string, areas: readonly Rect[]) {
  const s = book.sheet(id);
  if (!s) return {};
  const results: string[] = [];
  for (const b of areas) {
    const some = s.trimmed(b);
    if (some) each(some, (r, c) => isFormula(s.content(r, c)) && results.push(said(s, r, c)));
  }
  const errors = book.sheets.flatMap((sheet) => wrongIn(sheet, book.sheets.length > 1));
  return {
    ...(results.length && { results: results.slice(0, SHOWN).join("; ") }),
    ...(errors.length && {
      errors: errors.slice(0, SHOWN).join("; "),
      next: "Mend what you wrote that shows an error, in one more batch.",
    }),
  };
}
const said = (s: Sheet, r: number, c: number) => `${cellName({ r, c })} ${s.text(r, c)}`;
function each(b: Rect, see: (r: number, c: number) => void) {
  for (let r = b.r0; r <= b.r1; r++) for (let c = b.c0; c <= b.c1; c++) see(r, c);
}
function wrongIn(s: Sheet, named: boolean) {
  const out: string[] = [];
  s.cells.each((row, col, v) => {
    if (!isFormula(v) || !isError(s.results.get(`${row},${col}`))) return;
    const [r, c] = [s.rows.index(row), s.cols.index(col)];
    if (r >= 0 && c >= 0) out.push(`${named ? `${s.name}!` : ""}${said(s, r, c)}`);
  });
  return out;
}
