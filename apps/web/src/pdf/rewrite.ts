import { layoutText, topOf } from "@arture/engine";
import type { Line } from "@arture/pdf";
import type { NodeOf, TextRun } from "@arture/schema";
import { faceOf } from "./fonts";
import { respell, type Spot } from "./respell";
import type { PageNode, PdfSession } from "./session";

type Text = NodeOf<"text">;
const radians = (degrees: number) => (degrees * Math.PI) / 180;
const round = (v: number, to = 100) => Math.round(v * to) / to;

let measure: CanvasRenderingContext2D | null = null;
const ruler = () => {
  measure ??= document.createElement("canvas").getContext("2d");
  return measure!;
};

async function runsOf(s: PdfSession, page: PageNode, line: Line): Promise<TextRun[]> {
  const source = page.source!;
  const [read, from] = await Promise.all([
    s.words.page(source),
    s.reader.page(source.file, source.page),
  ]);
  const runs: TextRun[] = [];
  let at = 0;
  for (const part of line.strings) {
    // spaces that were put between two strings
    const start = line.text.indexOf(part.text, at);
    const text = line.text.slice(at, start + part.text.length);
    at = start + part.text.length;
    const face = await faceOf(
      { id: s.id, ydoc: s.engine.ydoc },
      from,
      source.file,
      part.font,
      read.letters.get(part.font),
    );
    const look = { ...face, size: round(part.size), color: part.color };
    const last = runs.at(-1);
    const same = last && Object.entries(look).every(([k, v]) => last[k as keyof TextRun] === v);
    if (last && same) last.text += text;
    else runs.push({ text, ...look });
  }
  return runs;
}

// a text layer that writes a line where it stands. its letters are set as wide as they were, also
// where the file spread them over a column
function layerOf(line: Line, runs: TextRun[], say: (runs: TextRun[]) => TextRun[]) {
  const base = { type: "text", lineHeight: 1.2, align: "left", valign: "top", autoSize: "width" };
  const lay = (r: TextRun[]) =>
    layoutText(ruler(), { ...base, x: 0, y: 0, w: 1e5, h: 0, runs: r } as unknown as Text);
  const loose = lay(runs);
  const count = [...line.text].length - 1;
  const spacing = count > 0 ? round((line.w - loose.width) / count, 1000) : 0;
  const most = line.size * 0.25;
  const set = say(Math.abs(spacing) < most ? runs.map((r) => ({ ...r, spacing })) : runs);
  const layout = lay(set);
  const [w, h] = [Math.ceil(layout.width + 1), Math.ceil(layout.height)];
  const baseline = topOf({ ...base, h } as unknown as Text, layout) + layout.lines[0]!.baseline;
  // layers turn about their middle
  const a = radians(line.angle);
  const [dx, dy] = [w / 2, h / 2 - baseline];
  const cx = line.x + dx * Math.cos(a) - dy * Math.sin(a);
  const cy = line.y + dx * Math.sin(a) + dy * Math.cos(a);
  return {
    name: "Text",
    autoSize: "width",
    x: round(cx - w / 2),
    y: round(cy - h / 2),
    w,
    h,
    rotation: round(line.angle),
    runs: set,
  };
}

// what a line says from now on: other words in some places of it, or the same in all of them
export type Rewrite = { line: Line; spots?: readonly Spot[]; words?: string };

// the ops that take lines out of a page and write each on a layer in its place. the strings leave
// the page, so nothing is left under what is written there. null where that cannot be done
export async function rewritten(s: PdfSession, page: PageNode, lines: readonly Rewrite[]) {
  if (!s.vp || !page.source) return null;
  const { said } = await s.words.page(page.source);
  const strings = lines.flatMap(({ line }) => line.strings);
  const gone = [...page.source.gone, ...strings.map((x) => [x.n, x.room] as [number, number])];
  const source = { ...page.source, gone, strings: said.length };
  const layers: object[] = [];
  for (const { line, spots = [], words = "" } of lines) {
    const runs = await runsOf(s, page, line);
    const say = (all: TextRun[]) => respell(all, spots, words);
    // nothing is left to write where a whole line was taken out
    if (!say(runs).some((r) => r.text.trim())) continue;
    layers.push({
      op: "create",
      id: `tmp_line_${page.id}_${layers.length}`,
      type: "text",
      parentId: page.id,
      props: layerOf(line, runs, say),
    });
  }
  try {
    // drawn before it is shown, so nothing flickers and a page that cannot be changed stays whole
    await s.sheets.ready(source, s.vp.view.zoom * s.vp.view.dpr);
  } catch {
    return null;
  }
  return [{ op: "update", id: page.id, props: { source } }, ...layers];
}
