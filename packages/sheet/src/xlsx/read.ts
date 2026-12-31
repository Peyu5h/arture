import { readRef } from "../a1";
import type { Book } from "../book";
import { joined } from "./cells-in";
import { themeOf } from "./colors";
import { marksOf } from "./rules-in";
import { type Opened, readSheet } from "./sheet-in";
import { looksOf } from "./styles-in";
import { unpack } from "./unpack";
import { kid, kids } from "./xml";

const LOST: [RegExp, string][] = [
  [/^xl\/comments|^xl\/threadedComments/, "comments"],
  [/^xl\/media\//, "pictures"],
  [/^xl\/pivotTables\//, "pivot tables"],
  [/vbaProject/, "macros"],
];

// fills an empty book from the bytes of a file
export function readXlsx(bytes: Uint8Array, book: Book): Opened {
  const files = unpack(bytes);
  const [main] = [...files.near("").values()].filter((r) => r.kind === "officeDocument");
  const path = main?.path ?? "xl/workbook.xml";
  const workbook = kid(files.tree(path), "workbook");
  if (!workbook) throw new Error("This is not an Excel file, or it is damaged.");
  const rels = files.near(path);
  const of = (kind: string) => [...rels.values()].find((r) => r.kind === kind)?.path;
  const theme = themeOf(files.tree(of("theme")));
  const styles = files.tree(of("styles"));
  const looks = looksOf(styles, theme);
  const marks = marksOf(styles, theme);
  const strings = (files.read(of("sharedStrings") ?? "") ?? "")
    .split(/<(?:\w+:)?si\b[^>]*>/)
    .slice(1)
    .map(joined);
  const names = new Map(
    kids(kid(workbook, "definedNames"), "definedName")
      .filter((n) => readRef(n.text) && !n.at.localSheetId)
      .map((n) => [n.at.name!.toLowerCase(), n.text]),
  );
  const done: Opened = {
    frozen: 0,
    lost: LOST.flatMap(([re, what]) => (files.names.some((n) => re.test(n)) ? what : [])),
  };
  const from1904 = /^(1|true)$/.test(kid(workbook, "workbookPr")?.at.date1904 ?? "") ? 1462 : 0;
  book.doc.transact(() => {
    // all of them before any formula, which may read one further on
    const made = kids(kid(workbook, "sheets"), "sheet").flatMap((s) => {
      const rel = rels.get(s.at.id ?? "");
      if (rel?.kind !== "worksheet") return [];
      const sheet = book.sheet(book.addSheet(s.at.name))!;
      if (s.at.state && s.at.state !== "visible") sheet.y.set("hidden", true);
      return [{ sheet, path: rel.path }];
    });
    if (made.length && made.every((m) => m.sheet.hidden)) made[0]!.sheet.y.delete("hidden");
    const all = { files, book, looks, marks, theme, strings, names, done, from1904 };
    for (const m of made) readSheet({ ...all, ...m });
  }, "file");
  return done;
}
