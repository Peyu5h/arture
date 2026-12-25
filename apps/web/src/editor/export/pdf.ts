import { drawLocal, type Engine, isBent, layoutText, topOf } from "@arture/engine";
import { mirrored, type Node, type NodeOf, type Paint, type Stroke } from "@arture/schema";
import {
  clip,
  concatTransformationMatrix as cm,
  drawObject,
  endPath,
  fill,
  LineCapStyle,
  LineJoinStyle,
  PDFDocument,
  type PDFName,
  PDFOperator,
  PDFOperatorNames,
  popGraphicsState,
  pushGraphicsState,
  StandardFonts,
  setDashPattern,
  setFillingRgbColor,
  setGraphicsState,
  setLineCap,
  setLineJoin,
  setLineWidth,
  setStrokingRgbColor,
  stroke,
} from "pdf-lib";
import { svgPathToOperators } from "pdf-lib/es/api/svgPath";
import { fontFiles } from "@/lib/font-catalogue";
import { images } from "@/lib/images";
import { sample, seeThrough } from "@/lib/pixels";
import { printOf } from "@/lib/presets";
import type { Out } from "./files";
import { HiddenText } from "./pdf-hidden";
import { shade } from "./pdf-shade";
import { fonts, outline, outlined } from "./pdf-text";
import { boxPath, ellipsePath } from "./shapes";

type Ops = PDFOperator[];
// the deep import is typed against pdf-lib's es build, the root import against cjs; same class at runtime
const svgOps = (d: string) => svgPathToOperators(d) as unknown as Ops;
const hex = (c: string) => ({
  r: parseInt(c.slice(1, 3), 16) / 255,
  g: parseInt(c.slice(3, 5), 16) / 255,
  b: parseInt(c.slice(5, 7), 16) / 255,
  a: c.length === 9 ? parseInt(c.slice(7), 16) / 255 : 1,
});
const BM: Record<NonNullable<Node["blend"]>, string> = {
  multiply: "Multiply",
  screen: "Screen",
  overlay: "Overlay",
  darken: "Darken",
  lighten: "Lighten",
  "soft-light": "SoftLight",
  difference: "Difference",
  color: "Color",
  luminosity: "Luminosity",
};
const solid = (ps: Paint[]) => ps.every((p) => p.t === "solid");

// what the vector writer cannot express is drawn by the canvas renderer and placed as an image
async function rasterised(n: Node) {
  if (n.effects?.length || n.type === "image") return true;
  if ("fills" in n && !solid(n.fills)) return true;
  if ("strokes" in n && !solid(n.strokes?.map((s) => s.paint) ?? [])) return true;
  if (n.type === "text") return !n.runs.every((r) => outlined(r.font));
  return false;
}

function margin(n: Node) {
  let m = 0;
  for (const e of n.effects ?? [])
    m += e.t === "shadow" ? e.blur * 1.5 + Math.max(Math.abs(e.x), Math.abs(e.y)) : e.r * 3;
  return Math.ceil(m);
}

export async function pdfPages(engine: Engine, pageIds: string[], name: string): Promise<Out> {
  await images.ready(engine);
  const doc = await PDFDocument.create();
  doc.setTitle(name);
  doc.setCreator("Arture");
  doc.setProducer("Arture");
  const helv = await doc.embedFont(StandardFonts.Helvetica);
  const hiddenText = new HiddenText(doc, helv);
  const measure = document.createElement("canvas").getContext("2d")!;

  for (const pageId of pageIds) {
    const page = engine.store.get(pageId) as NodeOf<"page">;
    const pdf = doc.addPage([page.w, page.h]);
    const states = new Map<string, PDFName>();
    let mode = "Normal";
    const alpha = (a: number) => {
      const v = Math.round(a * 1000) / 1000;
      const key = `${v} ${mode}`;
      let s = states.get(key);
      if (!s) {
        s = pdf.node.newExtGState("GS", doc.context.obj({ ca: v, CA: v, BM: mode }));
        states.set(key, s);
      }
      return setGraphicsState(s);
    };
    const fontKey = pdf.node.newFontDictionary("F", helv.ref);
    hiddenText.page(pdf);
    const paths = (d: string, kind: "fill" | "evenodd" | "stroke"): Ops => [
      ...svgOps(d),
      kind === "fill"
        ? fill()
        : kind === "stroke"
          ? stroke()
          : PDFOperator.of(PDFOperatorNames.FillEvenOdd),
    ];
    const paint = (
      d: string,
      n: { fills: Paint[]; strokes: Stroke[] },
      a: number,
      evenodd = false,
    ): Ops => {
      const ops: Ops = [];
      for (const f of n.fills) {
        if (f.t !== "solid") continue;
        const c = hex(f.color);
        ops.push(
          alpha(a * c.a),
          setFillingRgbColor(c.r, c.g, c.b),
          ...paths(d, evenodd ? "evenodd" : "fill"),
        );
      }
      for (const s of n.strokes) {
        if (s.paint.t !== "solid" || s.width <= 0) continue;
        const c = hex(s.paint.color);
        ops.push(
          alpha(a * c.a),
          setStrokingRgbColor(c.r, c.g, c.b),
          setLineWidth(s.width),
          setDashPattern(s.dash ?? [], 0),
          ...paths(d, "stroke"),
        );
      }
      return ops;
    };

    const text = async (n: NodeOf<"text">, a: number): Promise<Ops> => {
      const layout = layoutText(measure, n);
      const top = topOf(n, layout);
      const ops: Ops = [];
      for (const line of layout.lines) {
        const outlines: Ops = [];
        for (const p of line.pieces) {
          const r = p.run;
          const c = hex(r.color);
          const y = top + line.baseline + (p.y ?? 0);
          // a letter of a bent line turns about the start of its baseline
          const [cos, sin] = [Math.cos(p.turn ?? 0), Math.sin(p.turn ?? 0)];
          const turned = (letter: Ops): Ops =>
            p.turn
              ? [
                  pushGraphicsState(),
                  cm(cos, sin, -sin, cos, p.x - p.x * cos + y * sin, y - p.x * sin - y * cos),
                  ...letter,
                  popGraphicsState(),
                ]
              : letter;
          ops.push(alpha(a * c.a), setFillingRgbColor(c.r, c.g, c.b));
          if (r.underline)
            ops.push(
              ...turned(
                paths(
                  `M${p.x} ${y + r.size * 0.1}h${p.w}v${Math.max(1, r.size / 16)}h${-p.w}Z`,
                  "fill",
                ),
              ),
            );
          if (/^\s+$/.test(p.text)) continue;
          const chain = await fonts(r.font, r.weight, !!r.italic, p.text);
          // a family without an italic file is slanted, as the browser does
          const slant = !!r.italic && !fontFiles(r.font, r.weight, true)[0]?.italic;
          const d = outline(chain, p.text, {
            x: p.x,
            y,
            size: r.size,
            spacing: r.spacing ?? 0,
            italic: slant,
          });
          if (d) ops.push(...turned(paths(d, "fill")));
          for (const s of n.strokes ?? []) {
            if (!d || s.paint.t !== "solid" || s.width <= 0) continue;
            const o = hex(s.paint.color);
            outlines.push(
              alpha(a * o.a),
              setStrokingRgbColor(o.r, o.g, o.b),
              setLineWidth(s.width),
              setLineJoin(LineJoinStyle.Round),
              ...turned(paths(d, "stroke")),
            );
          }
          if (!isBent(n)) ops.push(...hiddenText.ops(fontKey, p.text, p.x, y, r.size, p.w));
        }
        ops.push(...outlines);
      }
      // found and read as one phrase, not letter by letter
      if (isBent(n)) {
        const said = n.runs.map((r) => r.text).join("");
        const { left, width, height } = layout;
        ops.push(...hiddenText.ops(fontKey, said, left, top + height, n.runs[0]!.size, width));
      }
      return ops;
    };

    const raster = async (n: Node, a: number): Promise<Ops> => {
      const m = margin(n);
      const src = n.type === "image" ? images.get(n.asset) : undefined;
      const native = src && "naturalWidth" in src ? src.naturalWidth / n.w : 3;
      const k = Math.max(1, Math.min(3, native, 4096 / (n.w + 2 * m), 4096 / (n.h + 2 * m)));
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil((n.w + 2 * m) * k);
      canvas.height = Math.ceil((n.h + 2 * m) * k);
      const ctx = canvas.getContext("2d")!;
      ctx.setTransform(k, 0, 0, k, m * k, m * k);
      drawLocal(ctx, engine.store, { ...n, opacity: 1 } as Node, new Map(), images.get);
      // photos that cover their box go in as jpeg, anything that can be see-through as png
      const boxed =
        n.type === "image" && !n.radius && !n.mask && n.fit !== "fit" && !n.effects?.length;
      const small = boxed && src ? sample(src, 200) : null;
      const opaque = !!small && !seeThrough(small);
      const blob = await new Promise<Blob | null>((r) =>
        canvas.toBlob(r, opaque ? "image/jpeg" : "image/png", 0.9),
      );
      if (!blob) return [];
      const bytes = new Uint8Array(await blob.arrayBuffer());
      const img = opaque ? await doc.embedJpg(bytes) : await doc.embedPng(bytes);
      const key = pdf.node.newXObject("Im", img.ref);
      const w = n.w + 2 * m;
      const h = n.h + 2 * m;
      return [
        alpha(a),
        pushGraphicsState(),
        cm(w, 0, 0, -h, -m, h - m),
        drawObject(key),
        popGraphicsState(),
      ];
    };

    const own = async (n: Node, a: number): Promise<Ops> => {
      switch (n.type) {
        case "rect":
        case "frame":
          return paint(boxPath(n), n, a);
        case "ellipse":
          return paint(ellipsePath(n.w, n.h), n, a);
        case "line":
          return paint(`M0 0L${n.w} ${n.h}`, { fills: [], strokes: n.strokes }, a);
        case "path": {
          const [vw, vh] = n.viewBox ?? [n.w, n.h];
          return [
            pushGraphicsState(),
            cm(n.w / vw, 0, 0, n.h / vh, 0, 0),
            setLineCap(LineCapStyle.Round),
            setLineJoin(LineJoinStyle.Round),
            ...paint(n.d, n, a, n.fillRule === "evenodd"),
            popGraphicsState(),
          ];
        }
        case "text":
          return text(n, a);
        default:
          return [];
      }
    };

    const node = async (n: Node, parentAlpha: number): Promise<Ops> => {
      if (!n.visible) return [];
      const outer = mode;
      if (n.blend) mode = BM[n.blend];
      const ops = await placed(n, parentAlpha);
      mode = outer;
      return ops;
    };

    const placed = async (n: Node, parentAlpha: number): Promise<Ops> => {
      const a = parentAlpha * n.opacity;
      const r = (n.rotation * Math.PI) / 180;
      const ops: Ops = [pushGraphicsState(), cm(1, 0, 0, 1, n.x + n.w / 2, n.y + n.h / 2)];
      if (r) ops.push(cm(Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0));
      ops.push(cm(1, 0, 0, 1, -n.w / 2, -n.h / 2));
      if (await rasterised(n)) {
        // the canvas already drew the whole subtree
        ops.push(...(await raster(n, a)), popGraphicsState());
        return ops;
      }
      const [fx, fy] = mirrored(n);
      if (fx < 0 || fy < 0) ops.push(cm(fx, 0, 0, fy, (n.w * (1 - fx)) / 2, (n.h * (1 - fy)) / 2));
      ops.push(...(await own(n, a)));
      if (n.type === "frame" && n.clip)
        ops.push(...svgOps(`M0 0H${n.w}V${n.h}H0Z`), clip(), endPath());
      if (n.type === "frame" || n.type === "group")
        for (const c of engine.store.childIds(n.id))
          ops.push(...(await node(engine.store.get(c)!, a)));
      ops.push(popGraphicsState());
      return ops;
    };

    const sheet = `M0 0H${page.w}V${page.h}H0Z`;
    const ground = (): Ops => {
      if (typeof page.background !== "string") return shade(doc, pdf, page.background, page);
      const bg = hex(page.background);
      return [alpha(bg.a), setFillingRgbColor(bg.r, bg.g, bg.b), ...paths(sheet, "fill")];
    };
    const ops: Ops = [
      pushGraphicsState(),
      cm(1, 0, 0, -1, 0, page.h),
      ...ground(),
      ...svgOps(sheet),
      clip(),
      endPath(),
    ];
    for (const c of engine.store.childIds(pageId))
      ops.push(...(await node(engine.store.get(c)!, 1)));
    ops.push(popGraphicsState());
    pdf.pushOperators(...ops);
    // on paper it is as large as the size says, and the printer can see where to cut
    const { ppi, bleed } = printOf(page.w, page.h);
    const k = 72 / ppi;
    pdf.scale(k, k);
    if (bleed)
      pdf.setTrimBox(bleed * k, bleed * k, (page.w - 2 * bleed) * k, (page.h - 2 * bleed) * k);
  }
  hiddenText.finish();
  const bytes = await doc.save();
  return { name: `${name}.pdf`, blob: new Blob([bytes as BlobPart], { type: "application/pdf" }) };
}
