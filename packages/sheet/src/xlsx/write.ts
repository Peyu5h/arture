import { zipSync } from "fflate";
import { cellName, rectName } from "../a1";
import type { Book } from "../book";
import { ROW, type Sheet } from "../sheet";
import type { TableSpec } from "../specs";
import { rowsOut, Strings } from "./cells-out";
import { chartOut, drawingOut } from "./charts-out";
import { notesOut } from "./notes";
import { checksOut, rulesOut } from "./rules-out";
import { Looks } from "./styles-out";
import { encoded, HEAD } from "./xml";

const MAIN = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const TYPE = "application/vnd.openxmlformats-officedocument";
const STYLES = {
  plain: "Light1",
  blue: "Medium2",
  green: "Medium7",
  amber: "Medium5",
  red: "Medium3",
};

type Link = { kind: string; to: string; out?: boolean };
const links = (all: Link[]) =>
  `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${all
    .map(
      (l, i) =>
        `<Relationship Id="rId${i + 1}" Type="${REL}/${l.kind}" Target="${encoded(l.to)}"${l.out ? ' TargetMode="External"' : ""}/>`,
    )
    .join("")}</Relationships>`;

// pieces of text as bytes, so a large sheet is never one enormous string
function bytes(parts: Iterable<string>): Uint8Array {
  const coder = new TextEncoder();
  const done: Uint8Array[] = [];
  let text = "";
  for (const p of parts) {
    text += p;
    if (text.length < 1 << 20) continue;
    done.push(coder.encode(text));
    text = "";
  }
  done.push(coder.encode(text));
  const out = new Uint8Array(done.reduce((n, d) => n + d.length, 0));
  let at = 0;
  for (const d of done) {
    out.set(d, at);
    at += d.length;
  }
  return out;
}

// the whole book as an excel file
export function writeXlsx(book: Book): Uint8Array {
  const files: Record<string, Uint8Array> = {};
  const types: string[] = [];
  const add = (path: string, parts: Iterable<string>, type?: string) => {
    files[path] = bytes(parts);
    if (type) types.push(`<Override PartName="/${path}" ContentType="${TYPE}.${type}+xml"/>`);
  };
  const looks = new Looks();
  const strings = new Strings();
  let charts = 0;
  let tables = 0;
  const { sheets } = book;
  sheets.forEach((sheet, i) => {
    const near: Link[] = [];
    const drawn = sheet.charts.flatMap((spec) => {
      const xml = chartOut(sheet, spec);
      return xml ? [{ spec, xml }] : [];
    });
    if (drawn.length) {
      add(
        `xl/drawings/drawing${i + 1}.xml`,
        [
          drawingOut(
            sheet,
            drawn.map((d) => d.spec),
          ),
        ],
        "drawing",
      );
      const own = drawn.map(({ xml }) => {
        add(`xl/charts/chart${++charts}.xml`, [xml], "drawingml.chart");
        return { kind: "chart", to: `../charts/chart${charts}.xml` };
      });
      files[`xl/drawings/_rels/drawing${i + 1}.xml.rels`] = bytes([links(own)]);
      near.push({ kind: "drawing", to: `../drawings/drawing${i + 1}.xml` });
    }
    const kept = tablesOf(sheet);
    for (const t of kept) {
      add(`xl/tables/table${++tables}.xml`, [tableOut(sheet, t, tables)], "spreadsheetml.table");
      near.push({ kind: "table", to: `../tables/table${tables}.xml` });
    }
    const notes = notesOut(sheet);
    if (notes) {
      add(`xl/comments${i + 1}.xml`, [notes.words], "spreadsheetml.comments");
      files[`xl/drawings/boxes${i + 1}.vml`] = bytes([notes.boxes]);
      near.push({ kind: "vmlDrawing", to: `../drawings/boxes${i + 1}.vml` });
      near.push({ kind: "comments", to: `../comments${i + 1}.xml` });
    }
    const linked = sheet.notes.filter((n) => n.link);
    for (const n of linked) near.push({ kind: "hyperlink", to: n.link!, out: true });
    const path = `xl/worksheets/sheet${i + 1}.xml`;
    add(path, sheetOut(sheet, looks, strings, near, kept), "spreadsheetml.worksheet");
    if (near.length) files[`xl/worksheets/_rels/sheet${i + 1}.xml.rels`] = bytes([links(near)]);
  });
  const first = Math.max(
    0,
    sheets.findIndex((s) => !s.hidden),
  );
  const list = sheets.map(
    (s, i) =>
      `<sheet name="${encoded(s.name)}" sheetId="${i + 1}"${s.hidden ? ' state="hidden"' : ""} r:id="rId${i + 1}"/>`,
  );
  add(
    "xl/workbook.xml",
    [
      `${HEAD}<workbook ${MAIN} xmlns:r="${REL}"><bookViews><workbookView activeTab="${first}"/></bookViews><sheets>${list.join("")}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`,
    ],
    "spreadsheetml.sheet.main",
  );
  add("xl/styles.xml", [looks.xml()], "spreadsheetml.styles");
  const { all } = strings;
  add("xl/sharedStrings.xml", stringsOut(all, strings.uses), "spreadsheetml.sharedStrings");
  files["xl/_rels/workbook.xml.rels"] = bytes([
    links([
      ...sheets.map((_, i) => ({ kind: "worksheet", to: `worksheets/sheet${i + 1}.xml` })),
      { kind: "styles", to: "styles.xml" },
      { kind: "sharedStrings", to: "sharedStrings.xml" },
    ]),
  ]);
  files["_rels/.rels"] = bytes([links([{ kind: "officeDocument", to: "xl/workbook.xml" }])]);
  files["[Content_Types].xml"] = bytes([
    `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="vml" ContentType="application/vnd.openxmlformats-officedocument.vmlDrawing"/>${types.join("")}</Types>`,
  ]);
  return zipSync(files, { level: 6 });
}

function* stringsOut(all: string[], uses: number) {
  yield `${HEAD}<sst ${MAIN} count="${uses}" uniqueCount="${all.length}">`;
  for (const s of all) yield `<si><t xml:space="preserve">${encoded(s)}</t></si>`;
  yield "</sst>";
}

type Table = Sheet["tables"][number];
// excel wants every column of a table to have a name of its own
const tablesOf = (sheet: Sheet) =>
  sheet.tables.filter((t) => {
    const names = Array.from({ length: t.c1 - t.c0 + 1 }, (_, i) => sheet.content(t.r0, t.c0 + i));
    const said = names
      .filter((n) => typeof n === "string" && n.trim())
      .map((n) => String(n).toLowerCase());
    return t.r1 > t.r0 && new Set(said).size === names.length;
  });
const covers = (t: Table, f: Table | NonNullable<Sheet["filter"]>) =>
  f.r0 === t.r0 && f.c0 === t.c0 && f.c1 === t.c1;

function tableOut(sheet: Sheet, t: Table, n: number): string {
  const { filter } = sheet;
  const ref = rectName(t);
  const cols = Array.from(
    { length: t.c1 - t.c0 + 1 },
    (_, i) =>
      `<tableColumn id="${i + 1}" name="${encoded(String(sheet.content(t.r0, t.c0 + i)))}"/>`,
  );
  const style = STYLES[t.tone satisfies TableSpec["tone"]];
  return `${HEAD}<table ${MAIN} id="${n}" name="Table${n}" displayName="Table${n}" ref="${ref}" totalsRowShown="0">${filter && covers(t, filter) ? `<autoFilter ref="${ref}"/>` : ""}<tableColumns count="${cols.length}">${cols.join("")}</tableColumns><tableStyleInfo name="TableStyle${style}" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>`;
}

function* sheetOut(sheet: Sheet, looks: Looks, strings: Strings, near: Link[], tables: Table[]) {
  const { frozen, filter, merges } = sheet;
  yield `${HEAD}<worksheet ${MAIN} xmlns:r="${REL}"><sheetViews><sheetView workbookViewId="0">`;
  if (frozen.r || frozen.c) {
    const corner = rectName({ r0: frozen.r, r1: frozen.r, c0: frozen.c, c1: frozen.c });
    const side = frozen.r && frozen.c ? "bottomRight" : frozen.r ? "bottomLeft" : "topRight";
    yield `<pane${frozen.c ? ` xSplit="${frozen.c}"` : ""}${frozen.r ? ` ySplit="${frozen.r}"` : ""} topLeftCell="${corner}" activePane="${side}" state="frozen"/>`;
  }
  yield `</sheetView></sheetViews><sheetFormatPr defaultRowHeight="${((sheet.part("sizes").get("r") as number | undefined) ?? ROW) * 0.75}" customHeight="1"/>${colsOut(sheet, looks)}<sheetData>`;
  yield* rowsOut(sheet, looks, strings);
  yield "</sheetData>";
  // inside a table the arrows belong to the table
  if (filter && !tables.some((t) => covers(t, filter)))
    yield `<autoFilter ref="${rectName(filter)}"/>`;
  if (merges.length)
    yield `<mergeCells count="${merges.length}">${merges.map((m) => `<mergeCell ref="${rectName(m)}"/>`).join("")}</mergeCells>`;
  yield rulesOut(sheet, looks.mark);
  yield checksOut(sheet);
  const ids = (kind: string) => near.flatMap((l, i) => (l.kind === kind ? [`rId${i + 1}`] : []));
  const linked = sheet.notes.filter((n) => n.link);
  const to = ids("hyperlink");
  if (to.length)
    yield `<hyperlinks>${linked.map((n, i) => `<hyperlink ref="${cellName(n)}" r:id="${to[i]}"/>`).join("")}</hyperlinks>`;
  for (const id of ids("drawing")) yield `<drawing r:id="${id}"/>`;
  for (const id of ids("vmlDrawing")) yield `<legacyDrawing r:id="${id}"/>`;
  if (tables.length)
    yield `<tableParts count="${tables.length}">${ids("table")
      .map((id) => `<tablePart r:id="${id}"/>`)
      .join("")}</tableParts>`;
  yield "</worksheet>";
}

// every column has a width here, as ours are wider than the ones excel starts with
function colsOut(sheet: Sheet, looks: Looks): string {
  const { colTrack, cols } = sheet;
  const own = [...sheet.part("sizes").keys(), ...sheet.part("hide").keys()]
    .filter((k) => k[0] === "c" && k.length > 1)
    .map((k) => cols.index(k.slice(1)));
  const looked = [...sheet.looks.map.keys()].flatMap((k) => /^,([^,]+)$/.exec(k)?.[1] ?? []);
  const last = Math.max(
    sheet.used.cols,
    26,
    ...own.map((c) => c + 1),
    ...looked.map((c) => cols.index(c) + 1),
  );
  const usual = (sheet.part("sizes").get("c") as number | undefined) ?? 104;
  const empty = sheet.rows.count - 1;
  const out: string[] = [];
  for (let c = 0; c < last; c++) {
    const px = colTrack.sizeOf(c);
    const look =
      looked.includes(cols.id(c)) || sheet.looks.map.has(",") ? looks.of(sheet.style(empty, c)) : 0;
    out.push(
      `<col min="${c + 1}" max="${c + 1}" width="${Math.round(((px || usual) / 7) * 100) / 100}" customWidth="1"${px ? "" : ' hidden="1"'}${look ? ` style="${look}"` : ""}/>`,
    );
  }
  return `<cols>${out.join("")}</cols>`;
}
