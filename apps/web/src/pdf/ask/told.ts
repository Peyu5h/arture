import { textOf as wordsOf } from "@arture/pdf";
import { localDocs } from "@/lib/local-docs";
import { contentsOf } from "../contents";
import type { PdfSession } from "../session";
import { numberOf, pageText } from "./read";

const LISTED = 60;
const MOST = 9000;

// pages of one size after each other, as one line
function sizes(s: PdfSession) {
  const runs: { from: number; to: number; size: string }[] = [];
  s.pages.forEach(({ w, h }, i) => {
    const size = `${Math.round(w)} x ${Math.round(h)}`;
    const last = runs.at(-1);
    if (last?.size === size) last.to = i + 1;
    else runs.push({ from: i + 1, to: i + 1, size });
  });
  return runs
    .slice(0, LISTED)
    .map(({ from, to, size }) => `${from === to ? from : `${from}-${to}`}: ${size}`)
    .join(", ");
}

// the file in words, for the agent: what is in it, and the page on screen
export async function told(s: PdfSession) {
  const { page, pages, picked, engine } = s;
  if (!page) return "there are no pages yet; the person can add a PDF, a picture or a blank page";
  const [contents, form, here] = await Promise.all([
    contentsOf(s).catch(() => []),
    s.hasForm().catch(() => false),
    pageText(s, page),
  ]);
  const chosen = pages.filter((p) => s.chosen.has(p.id)).map((p) => numberOf(s, p.id));
  return [
    `${JSON.stringify(localDocs.get(s.id)?.title ?? "File")}, ${pages.length} pages in points, ${sizes(s)}`,
    `page ${numberOf(s, page.id)} is on screen`,
    chosen.length > 1 && `chosen pages: ${chosen.join(", ")}`,
    picked.length > 0 && `chosen words: ${JSON.stringify(wordsOf(picked))}`,
    engine.selected.length > 0 && `chosen things: ${engine.selected.join(", ")}`,
    form && "it has a form to fill in",
    Object.keys(s.every.settings).length > 0 && `every page: ${JSON.stringify(s.every.settings)}`,
    contents.length > 0 && "contents:",
    ...contents
      .slice(0, LISTED)
      .map((e) => `${"  ".repeat(e.level)}${e.title} (${numberOf(s, e.page)})`),
    "",
    here.slice(0, MOST),
  ]
    .filter((x) => x !== false)
    .join("\n");
}
