import { drawLocal, type Engine, layoutText } from "@arture/engine";
import type { Node, NodeOf, Paint } from "@arture/schema";
import {
  beginText,
  clip,
  concatTransformationMatrix as cm,
  drawObject,
  endPath,
  endText,
  fill,
  LineCapStyle,
  LineJoinStyle,
  PDFDocument,
  type PDFFont,
  type PDFName,
  PDFOperator,
  PDFOperatorNames,
  popGraphicsState,
  pushGraphicsState,
  StandardFonts,
  setCharacterSqueeze,
  setFillingRgbColor,
  setFontAndSize,
  setGraphicsState,
  setLineCap,
  setLineJoin,
  setLineWidth,
  setStrokingRgbColor,
  setTextMatrix,
  setTextRenderingMode,
  showText,
  stroke,
  TextRenderingMode,
} from "pdf-lib";
import { svgPathToOperators } from "pdf-lib/es/api/svgPath";
import { fontFile } from "@/lib/font-catalogue";
import { images } from "@/lib/images";
import type { Out } from "./files";
import { face, outline } from "./pdf-text";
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
const solid = (ps: Paint[]) => ps.every((p) => p.t === "solid");

// what the vector writer cannot express is drawn by the canvas renderer and placed as an image
async function rasterised(n: Node) {
  if (n.effects?.length || n.type === "image") return true;
  if ("fills" in n && !solid(n.fills)) return true;
  if ("strokes" in n && !solid(n.strokes.map((s) => s.paint))) return true;
  if (n.type === "text")
    return (await Promise.all(n.runs.map((r) => face(r.font, r.weight, !!r.italic)))).includes(
      null,
    );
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
  const latin = new Set(helv.getCharacterSet());
  const measure = document.createElement("canvas").getContext("2d")!;

  for (const pageId of pageIds) {
    const page = engine.store.get(pageId) as NodeOf<"page">;
    const pdf = doc.addPage([page.w, page.h]);
    const states = new Map<number, PDFName>();
    const alpha = (a: number) => {
      const v = Math.round(a * 1000) / 1000;
      let s = states.get(v);
      if (!s) {
        s = pdf.node.newExtGState("GS", doc.context.obj({ ca: v, CA: v }));
        states.set(v, s);
      }
      return setGraphicsState(s);
    };
    const fontKey = pdf.node.newFontDictionary("F", helv.ref);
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
      n: { fills: Paint[]; strokes: { paint: Paint; width: number }[] },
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
          ...paths(d, "stroke"),
        );
      }
      return ops;
    };

    const text = async (n: NodeOf<"text">, a: number): Promise<Ops> => {
      const { lines, height } = layoutText(measure, n);
      const top =
        n.valign === "middle" ? (n.h - height) / 2 : n.valign === "bottom" ? n.h - height : 0;
      const ops: Ops = [];
      for (const line of lines)
        for (const p of line.pieces) {
          const r = p.run;
          const c = hex(r.color);
          const y = top + line.baseline;
          ops.push(alpha(a * c.a), setFillingRgbColor(c.r, c.g, c.b));
          if (r.underline)
            ops.push(
              ...paths(
                `M${p.x} ${y + r.size * 0.1}h${p.w}v${Math.max(1, r.size / 16)}h${-p.w}Z`,
                "fill",
              ),
            );
          if (/^\s+$/.test(p.text)) continue;
          const font = (await face(r.font, r.weight, !!r.italic))!;
          // a family without an italic file is slanted, as the browser does
          const slant = !!r.italic && !fontFile(r.font, r.weight, true)?.italic;
          const d = outline(font, p.text, {
            x: p.x,
            y,
            size: r.size,
            spacing: r.spacing ?? 0,
            italic: slant,
          });
          if (d) ops.push(...paths(d, "fill"));
          ops.push(...hidden(helv, latin, fontKey, p.text, p.x, y, r.size, p.w));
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
      const opaque = n.type === "image" && !n.radius && n.fit !== "fit" && !n.effects?.length;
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
      ops.push(...(await own(n, a)));
      if (n.type === "frame" && n.clip)
        ops.push(...svgOps(`M0 0H${n.w}V${n.h}H0Z`), clip(), endPath());
      if (n.type === "frame" || n.type === "group")
        for (const c of engine.store.childIds(n.id))
          ops.push(...(await node(engine.store.get(c)!, a)));
      ops.push(popGraphicsState());
      return ops;
    };

    const bg = hex(page.background);
    const ops: Ops = [
      pushGraphicsState(),
      cm(1, 0, 0, -1, 0, page.h),
      alpha(bg.a),
      setFillingRgbColor(bg.r, bg.g, bg.b),
      ...paths(`M0 0H${page.w}V${page.h}H0Z`, "fill"),
      ...svgOps(`M0 0H${page.w}V${page.h}H0Z`),
      clip(),
      endPath(),
    ];
    for (const c of engine.store.childIds(pageId))
      ops.push(...(await node(engine.store.get(c)!, 1)));
    ops.push(popGraphicsState());
    pdf.pushOperators(...ops);
  }
  const bytes = await doc.save();
  return { name: `${name}.pdf`, blob: new Blob([bytes as BlobPart], { type: "application/pdf" }) };
}

// invisible text over the outlines so the pdf can be searched, selected and read aloud
function hidden(
  helv: PDFFont,
  latin: Set<number>,
  key: PDFName,
  s: string,
  x: number,
  y: number,
  size: number,
  w: number,
): Ops {
  const str = [...s].filter((ch) => latin.has(ch.codePointAt(0)!)).join("");
  const natural = str ? helv.widthOfTextAtSize(str, size) : 0;
  if (!natural) return [];
  return [
    beginText(),
    setFontAndSize(key, size),
    setTextRenderingMode(TextRenderingMode.Invisible),
    setCharacterSqueeze((w / natural) * 100),
    setTextMatrix(1, 0, 0, -1, x, y),
    showText(helv.encodeText(str)),
    endText(),
  ];
}
