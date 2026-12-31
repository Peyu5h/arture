import type { Point } from "@arture/pdf";
import { ensureFont } from "@/lib/font-catalogue";
import { pictureOf } from "../bring";
import type { PdfSession } from "../session";
import { LOOK, lineSize } from "../text-size";
import { boxOf, smooth } from "../tool/shapes";
import type { Signature } from "./kept";

type Box = { x: number; y: number; w: number; h: number };
type Drawn = { w: number; h: number; make: (at: Box) => object };

// pt a signature is wide when it has the whole page to itself
const WIDE = 160;
const TALL = 60;

// strokes as one outline, from the corner of the box they fill
export function strokesOf(strokes: readonly (readonly Point[])[]) {
  const { x, y, w, h } = boxOf(strokes.flat());
  const at = (p: Point) => `${(p.x - x).toFixed(1)} ${(p.y - y).toFixed(1)}`;
  return { w: Math.max(1, w), h: Math.max(1, h), d: strokes.map((s) => smooth(s, at)).join("") };
}

function drawn({ strokes, color }: Extract<Signature, { kind: "drawn" }>): Drawn {
  const { w, h, d } = strokesOf(strokes);
  const make = (at: Box) => ({
    type: "path",
    viewBox: [w, h],
    d,
    fills: [],
    strokes: [{ paint: { t: "solid", color }, width: Math.max(0.8, at.w / 90), align: "center" }],
  });
  return { w, h, make };
}

async function typed({ text, font, color }: Extract<Signature, { kind: "typed" }>): Promise<Drawn> {
  await ensureFont(font);
  const run = { text, font, color, weight: 400 };
  const { w, h } = lineSize(run);
  const make = (at: Box) => ({ ...LOOK, type: "text", runs: [{ ...run, size: at.w / w }] });
  return { w, h, make };
}

async function photographed(s: PdfSession, file: File): Promise<Drawn> {
  const { asset, width: w, height: h } = await pictureOf(s, file);
  return { w, h, make: () => ({ type: "image", asset, fit: "fill" }) };
}

// puts a signature in the middle of the screen, or in a field made for one
export async function sign(
  s: PdfSession,
  signature: Signature | File,
  where: NonNullable<PdfSession["signing"]>,
) {
  const { vp, page } = s;
  if (!vp || !page) return;
  const what =
    signature instanceof File
      ? await photographed(s, signature)
      : signature.kind === "drawn"
        ? drawn(signature)
        : await typed(signature);
  const c = vp.toWorld();
  const free = { x: c.x - WIDE / 2, y: c.y - TALL / 2, w: WIDE, h: TALL };
  const room = where === "here" ? free : where.box;
  const k = Math.min(room.w / what.w, room.h / what.h);
  const [w, h] = [what.w * k, what.h * k];
  const at = { x: room.x + (room.w - w) / 2, y: room.y + (room.h - h) / 2, w, h };
  const { type, ...props } = what.make(at) as { type: string };
  const parentId = where === "here" ? page.id : where.page;
  const { ids } = vp.apply("Sign", [
    { op: "create", id: "tmp_new", type, parentId, props: { name: "Signature", ...at, ...props } },
  ]);
  if (!ids.tmp_new) return;
  if (parentId !== vp.pageId) vp.activate(parentId);
  s.use("select");
  s.engine.select([ids.tmp_new]);
}
