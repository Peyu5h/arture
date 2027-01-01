import type { Line } from "@arture/pdf";
import type { Node } from "@arture/schema";
import { commentsIn } from "../note/in-file";
import { isNote } from "../note/note";
import { textOf } from "../replace";
import { boxesOver, meets, wordsIn } from "../save/words";
import type { PageNode, PdfSession } from "../session";
import { HIDE } from "../tool/shapes";

type Box = { x: number; y: number; w: number; h: number };
const HIDDEN = "[hidden]";
const round = (v: number) => Math.round(v);
export const numberOf = (s: PdfSession, id: string) => s.pages.findIndex((p) => p.id === id) + 1;

// what is under a box that hides stays between the person and the page
function shown(line: Line, boxes: readonly Box[]) {
  if (!boxes.length) return line.text;
  const words = wordsIn(line).map((w) => (boxes.some((b) => meets(w, b)) ? HIDDEN : w.text));
  return words.filter((w, i) => w !== HIDDEN || words[i - 1] !== HIDDEN).join(" ");
}
const over = (a: Box, b: Box) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

function layer(n: Node, boxes: readonly Box[]) {
  const at = `at ${[n.x, n.y, n.w, n.h].map(round).join(" ")}`;
  if (isNote(n)) return `${n.id} note ${at}: ${JSON.stringify(n.name ?? "")}`;
  if (n.role === HIDE) return `${n.id} hides what is under it, ${at}`;
  if (n.type === "text") {
    const text = boxes.some((b) => over(n, b)) ? HIDDEN : textOf(n);
    return `${n.id} text ${at}, size ${round(n.runs[0]?.size ?? 0)}: ${JSON.stringify(text)}`;
  }
  return `${n.id} ${n.name || n.type} ${at}`;
}

async function fields(s: PdfSession, { source }: PageNode) {
  const all = source ? await s.forms.on(source).catch(() => []) : [];
  return all.map((f) => {
    const head = `field ${JSON.stringify(f.name)}`;
    const label = f.label === f.name ? "" : ` (${f.label})`;
    if (f.kind === "sign") return `${head}${label}: the person signs here`;
    const value = f.kind === "text" && f.secret ? HIDDEN : s.forms.valueOf(source!.file, f);
    const more =
      f.kind === "list"
        ? `, one of ${JSON.stringify(f.options.map((o) => o.label))}`
        : f.kind === "text"
          ? ""
          : `, a box to tick, ${value === f.on ? "ticked" : "empty"}`;
    const said = f.kind === "text" || f.kind === "list" ? `: ${JSON.stringify(value)}` : "";
    return `${head}${label}${said}${more}${f.must ? ", has to be filled in" : ""}`;
  });
}

// the lines of a page by their number, which edits go by
export async function linesOn(s: PdfSession, page: PageNode) {
  const read = page.source && (await s.words.page(page.source).catch(() => null));
  const boxes = boxesOver(s, page.id);
  return (read?.lines ?? []).map((line, i) => ({ line, n: i + 1, text: shown(line, boxes) }));
}

// a page in plain text
export async function pageText(s: PdfSession, page: PageNode) {
  const boxes = boxesOver(s, page.id);
  const lines = await linesOn(s, page);
  const layers = s.engine.store.descendants(page.id).flatMap((id) => {
    const n = s.engine.store.get(id);
    return n ? layer(n, boxes) : [];
  });
  const said = page.source ? await commentsIn(s, page.source).catch(() => []) : [];
  return [
    `page ${numberOf(s, page.id)}, ${round(page.w)} x ${round(page.h)}:`,
    ...lines.map(({ n, line, text }) => `${n}| ${text}${line.strings[0]!.hidden ? " (scan)" : ""}`),
    !lines.length && (page.source ? "no words: look at it, or scan it" : "a blank page"),
    ...said.map(({ by, text }) => `comment${by && ` by ${by}`}: ${JSON.stringify(text)}`),
    ...(layers.length ? ["on it:", ...layers] : []),
    ...(await fields(s, page)),
  ]
    .filter(Boolean)
    .join("\n");
}

const MOST = 24_000;
// as many pages as fit, and where to go on
export async function readPages(s: PdfSession, pages: readonly PageNode[]) {
  let text = "";
  for (const page of pages) {
    const next = await pageText(s, page);
    if (text && text.length + next.length > MOST)
      return `${text}\n\nThere is more: read on from page ${numberOf(s, page.id)}.`;
    text += `${text && "\n\n"}${next.slice(0, MOST)}`;
  }
  return text;
}

const FOUND = 80;
export async function findLines(s: PdfSession, wanted: string) {
  const small = wanted.toLocaleLowerCase();
  const hits: string[] = [];
  for (const page of s.pages) {
    const all = [
      ...(await linesOn(s, page)).map(({ n, text }) => ({ at: `line ${n}`, text })),
      ...s.engine.store.descendants(page.id).flatMap((id) => {
        const n = s.engine.store.get(id);
        const hidden = n && boxesOver(s, page.id).some((b) => over(n, b));
        return n?.type === "text" && !hidden ? { at: id, text: textOf(n) } : [];
      }),
    ];
    for (const { at, text } of all)
      if (text.toLocaleLowerCase().includes(small))
        hits.push(`page ${numberOf(s, page.id)}, ${at}: ${text}`);
    if (hits.length >= FOUND) return `${hits.slice(0, FOUND).join("\n")}\nand more`;
  }
  return hits.join("\n") || "nowhere in the file";
}
