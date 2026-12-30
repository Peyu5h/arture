import { layoutText, topOf } from "@arture/engine";
import type { Line } from "@arture/pdf";
import type { NodeOf, TextRun } from "@arture/schema";
import { toast } from "@arture/ui";
import { faceOf } from "./fonts";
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
function layerOf(
  line: Line,
  runs: TextRun[],
): Pick<Text, "x" | "y" | "w" | "h" | "rotation" | "runs"> {
  const base = { type: "text", lineHeight: 1.2, align: "left", valign: "top", autoSize: "width" };
  const lay = (r: TextRun[]) =>
    layoutText(ruler(), { ...base, x: 0, y: 0, w: 1e5, h: 0, runs: r } as unknown as Text);
  const loose = lay(runs);
  const count = [...line.text].length - 1;
  const spacing = count > 0 ? round((line.w - loose.width) / count, 1000) : 0;
  const most = line.size * 0.25;
  const set = Math.abs(spacing) < most ? runs.map((r) => ({ ...r, spacing })) : runs;
  const layout = lay(set);
  const [w, h] = [Math.ceil(layout.width + 1), Math.ceil(layout.height)];
  const baseline = topOf({ ...base, h } as unknown as Text, layout) + layout.lines[0]!.baseline;
  // layers turn about their middle
  const a = radians(line.angle);
  const [dx, dy] = [w / 2, h / 2 - baseline];
  const cx = line.x + dx * Math.cos(a) - dy * Math.sin(a);
  const cy = line.y + dx * Math.sin(a) + dy * Math.cos(a);
  return {
    x: round(cx - w / 2),
    y: round(cy - h / 2),
    w,
    h,
    rotation: round(line.angle),
    runs: set,
  };
}

// turns a line of the page into a text layer in its place, open to be written in. the strings
// leave the page, so nothing is left under what is written there. a line that is left as it was
// goes back to being a part of the page
export async function changeLine(s: PdfSession, page: PageNode, line: Line, open = true) {
  const { vp, engine } = s;
  if (!vp || !page.source) return;
  const { said } = await s.words.page(page.source);
  const gone = [...page.source.gone, ...line.strings.map((x) => [x.n, x.room] as [number, number])];
  const source = { ...page.source, gone, strings: said.length };
  const runs = await runsOf(s, page, line);
  try {
    // drawn before it is shown, so nothing flickers and a page that cannot be changed stays whole
    await s.sheets.ready(source, vp.view.zoom * vp.view.dpr);
  } catch {
    toast("This line cannot be changed", {
      description: "This page is written in a way that would put other words at risk.",
    });
    return;
  }
  const mark = engine.history.mark();
  const { ids } = vp.apply("Change text", [
    { op: "update", id: page.id, props: { source } },
    {
      op: "create",
      id: "tmp_line",
      type: "text",
      parentId: page.id,
      props: { name: "Text", autoSize: "width", ...layerOf(line, runs) },
    },
  ]);
  const id = ids.tmp_line;
  if (!id) return;
  engine.select([id]);
  if (!open) return;
  const made = engine.store.get(id);
  vp.editText(id);
  const off = vp.subscribe(() => {
    if (vp.state.editing === id) return;
    off();
    // the text editor hands over what was typed when it goes, which is before this
    setTimeout(() => {
      const now = engine.store.get(id);
      if (now && JSON.stringify(now) === JSON.stringify(made)) engine.history.restore(mark);
    });
  });
}
