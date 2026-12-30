import { paste, pasteText, readCsv, type Style, said, take, writeCsv } from "@arture/sheet";
import { toast } from "@arture/ui";
import type { Session } from "./session";

const MARK = "data-arture-clip";
let last = "";
let words = "";

const safe = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
function css(s: Style): string {
  const line = [s.underline && "underline", s.strike && "line-through"].filter(Boolean).join(" ");
  return [
    s.bold && "font-weight:600",
    s.italic && "font-style:italic",
    line && `text-decoration:${line}`,
    s.color && `color:${s.color}`,
    s.fill && `background-color:${s.fill}`,
    s.align && `text-align:${s.align}`,
    s.size && `font-size:${s.size}px`,
  ]
    .filter(Boolean)
    .join(";");
}

// as a table for other programs, and whole for this one
export function copy(s: Session, data: DataTransfer, cut = false) {
  const { sheet } = s;
  const clip = take(sheet, s.area, cut);
  const { from } = clip;
  const rows: string[][] = [];
  const html: string[] = [];
  for (let r = from.r0; r <= from.r1; r++) {
    if (!sheet.rowTrack.sizeOf(r)) continue;
    const row: string[] = [];
    const cells: string[] = [];
    for (let c = from.c0; c <= from.c1; c++) {
      if (!sheet.colTrack.sizeOf(c)) continue;
      const m = sheet.mergeAt(r, c);
      const style = sheet.style(r, c);
      const { text } = said(sheet.value(r, c), style.format);
      row.push(text);
      if (m && (m.r0 !== r || m.c0 !== c)) continue;
      const size = m ? ` rowspan="${m.r1 - m.r0 + 1}" colspan="${m.c1 - m.c0 + 1}"` : "";
      const look = css(style);
      cells.push(`<td${size}${look && ` style="${look}"`}>${safe(text)}</td>`);
    }
    rows.push(row);
    html.push(`<tr>${cells.join("")}</tr>`);
  }
  last = crypto.randomUUID();
  words = writeCsv(rows, "\t");
  data.setData("text/plain", words);
  data.setData("text/html", `<table ${MARK}="${last}">${html.join("")}</table>`);
  s.clip = clip;
  s.changed();
}

export function put(s: Session, data: DataTransfer, values = false) {
  const html = data.getData("text/html");
  const text = data.getData("text/plain");
  const at = s.area;
  if (s.clip && (html.includes(`${MARK}="${last}"`) || text === words)) {
    const to = paste(s.book, s.sheet, at, s.clip, values ? "values" : "all");
    if (s.clip.cut) s.clip = null;
    return s.select([to], { r: to.r0, c: to.c0 });
  }
  const rows = (!values && tableOf(html)) || readCsv(text, "\t");
  if (!rows.length) return;
  const to = pasteText(s.book, s.sheet, at, rows);
  s.select([to], { r: to.r0, c: to.c0 });
}

// the words of a table somebody copied from a page or another spreadsheet
function tableOf(html: string): string[][] | null {
  if (!/<table/i.test(html)) return null;
  const table = new DOMParser().parseFromString(html, "text/html").querySelector("table");
  if (!table) return null;
  const out: string[][] = [];
  [...table.rows].forEach((tr, r) => {
    out[r] ??= [];
    const row = out[r];
    let c = 0;
    for (const td of tr.cells) {
      while (row[c] !== undefined) c++;
      for (const br of td.querySelectorAll("br")) br.replaceWith("\n");
      const text = (td.textContent ?? "").replace(/\u00a0/g, " ").trim();
      const tall = Math.min(td.rowSpan, table.rows.length - r);
      for (let y = 0; y < tall; y++)
        for (let x = 0; x < td.colSpan; x++) {
          out[r + y] ??= [];
          out[r + y]![c + x] = x || y ? "" : text;
        }
      c += td.colSpan;
    }
  });
  return out.map((row) => Array.from(row, (v) => v ?? ""));
}

// from a menu there is no event that carries the clipboard
export function copyChosen(s: Session, cut = false) {
  s.focus();
  const on = (e: ClipboardEvent) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.clipboardData) copy(s, e.clipboardData, cut);
  };
  addEventListener("copy", on, { capture: true, once: true });
  document.execCommand("copy");
  removeEventListener("copy", on, { capture: true });
}
export async function pasteFrom(s: Session, values = false) {
  try {
    const data = new DataTransfer();
    for (const item of await navigator.clipboard.read())
      for (const kind of ["text/plain", "text/html"])
        if (item.types.includes(kind)) data.setData(kind, await (await item.getType(kind)).text());
    put(s, data, values);
  } catch {
    const key = /Mac/.test(navigator.platform) ? "Cmd" : "Ctrl";
    toast("The browser did not allow it", { description: `Press ${key} V to paste.` });
  }
}
