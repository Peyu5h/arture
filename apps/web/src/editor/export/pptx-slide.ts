import { type DocStore, fitRect, layoutText } from "@arture/engine";
import type { Node, NodeOf, Paint, Stroke } from "@arture/schema";
import type { Picture, Placed, Tools } from "./pptx-pictures";
import {
  type Box,
  boxGeometry,
  fill,
  freeform,
  line,
  type Place,
  preset,
  shadow,
  xfrm,
} from "./pptx-shape";
import { esc, textBox, topOf } from "./pptx-text";

// the opacity of everything around a layer, and what to add to its place
type Level = { a: number; x: number; y: number };
type Shape = NodeOf<"rect"> | NodeOf<"frame"> | NodeOf<"ellipse"> | NodeOf<"path"> | NodeOf<"line">;

const RECT = preset("rect");
const wordsOf = (n: Node) =>
  n.type === "text" ? n.runs.map((r) => r.text).join("") : n.type === "image" ? (n.name ?? "") : "";

// the box a turned layer takes in its parent
function bounds(n: Node, b: Box): Box {
  const a = (n.rotation * Math.PI) / 180;
  const p = turned(n, b);
  const w = Math.abs(b.w * Math.cos(a)) + Math.abs(b.h * Math.sin(a));
  const h = Math.abs(b.w * Math.sin(a)) + Math.abs(b.h * Math.cos(a));
  return { x: p.x + (b.w - w) / 2, y: p.y + (b.h - h) / 2, w, h };
}

// a box in a layer's own space, as a box in its parent that turns about its own middle
function turned(n: Node, b: Box): Place {
  const a = (n.rotation * Math.PI) / 180;
  const [dx, dy] = [b.x + b.w / 2 - n.w / 2, b.y + b.h / 2 - n.h / 2];
  const x = n.x + n.w / 2 + dx * Math.cos(a) - dy * Math.sin(a) - b.w / 2;
  const y = n.y + n.h / 2 + dx * Math.sin(a) + dy * Math.cos(a) - b.h / 2;
  return { x, y, w: b.w, h: b.h, rotation: n.rotation };
}

// the layers of a page as one slide. what the format has no words for goes in as a picture of
// just that layer; the pictures are numbered from rId2 in the order they come back
export async function slideXml(
  store: DocStore,
  page: NodeOf<"page">,
  tools: Tools,
  k: number,
  at: { x: number; y: number },
) {
  const pictures: Picture[] = [];
  let ids = 1;
  const about = (n: Node, descr = "") =>
    `<p:cNvPr id="${++ids}" name="${esc(n.name ?? n.type)}"${descr && ` descr="${esc(descr)}"`}/>`;
  const moved = (p: Place, l: Level) => ({ ...p, x: p.x + l.x, y: p.y + l.y });

  const pic = (
    n: Node,
    picture: Picture,
    place: Place,
    a: number,
    o: { crop?: string; geometry?: string; fx?: string } = {},
  ) => {
    let i = pictures.indexOf(picture);
    if (i < 0) i = pictures.push(picture) - 1;
    const see = a < 1 ? `<a:alphaModFix amt="${Math.round(a * 100_000)}"/>` : "";
    return `<p:pic><p:nvPicPr>${about(n, wordsOf(n))}<p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId${i + 2}">${see}</a:blip>${o.crop ?? ""}<a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>${xfrm(place, k)}${o.geometry ?? RECT}${o.fx ?? ""}</p:spPr></p:pic>`;
  };
  const drawn = (n: Node, p: Placed | null, l: Level, a: number, free = false) =>
    p ? pic(n, p.picture, moved(free ? p.box : turned(n, p.box), l), a) : "";

  const shape = (n: Shape, place: Place, a: number, geometry: string) => {
    const [vw, vh] = (n.type === "path" && n.viewBox) || [n.w, n.h];
    // a drawing's lines grow with it
    const grow = n.type === "path" ? Math.sqrt((n.w * n.h) / (vw * vh) || 1) : 1;
    const round = n.type === "path";
    const one = (f: Paint | undefined, s: Stroke | undefined, fx: string) => {
      const wide = s && { ...s, width: s.width * grow };
      const tag = n.type === "line" ? "cxnSp" : "sp";
      return `<p:${tag}><p:nv${tag === "sp" ? "Sp" : "CxnSp"}Pr>${about(n)}<p:cNv${tag === "sp" ? "Sp" : "CxnSp"}Pr/><p:nvPr/></p:nv${tag === "sp" ? "Sp" : "CxnSp"}Pr><p:spPr>${xfrm(place, k)}${geometry}${fill(f, a, n.w, n.h)}${line(wide, a, k, n, round)}${fx}</p:spPr></p:${tag}>`;
    };
    const fills = ("fills" in n ? n.fills : []).filter((f) => f.t !== "image");
    const lines = n.strokes.filter((s) => s.width > 0 && s.paint.t !== "image");
    const fx = shadow(n.effects, a, k);
    if (!fills.length && !lines.length) return "";
    if (fills.length < 2 && lines.length < 2) return one(fills[0], lines[0], fx);
    // a shape has one fill and one line there, so each paint gets its own
    return [...fills.map((f) => [f] as const), ...lines.map((s) => [undefined, s] as const)]
      .map(([f, s], i) => one(f, s, i ? "" : fx))
      .join("");
  };

  const image = async (n: NodeOf<"image">, place: Place, l: Level, a: number) => {
    const p = await tools.photo(n);
    const geometry = n.mask ? freeform(n.mask, [100, 100], n, k) : boxGeometry(n, k);
    // the canvas shows a grey box while a photo is missing
    if (!p) return shape({ ...n, type: "rect", fills: [GREY], strokes: [] }, place, a, RECT);
    const r = fitRect(p.w, p.h, n.w, n.h, n.fit, n.crop);
    const loose = r.dw < n.w - 0.5 || r.dh < n.h - 0.5;
    if (loose && (n.mask || geometry !== RECT)) return drawn(n, await tools.layer(n), l, a);
    const side = (v: number) => Math.round(Math.max(0, v) * 100_000);
    const crop = `<a:srcRect l="${side(r.sx / p.w)}" t="${side(r.sy / p.h)}" r="${side(1 - (r.sx + r.sw) / p.w)}" b="${side(1 - (r.sy + r.sh) / p.h)}"/>`;
    const box = { ...place, x: place.x + r.dx, y: place.y + r.dy, w: r.dw, h: r.dh };
    return pic(n, p.picture, box, a, { crop, geometry, fx: shadow(n.effects, a, k) });
  };

  // what only a picture can show
  const pictured = (n: Node) => {
    const fx = n.effects ?? [];
    if (n.type === "group") return false;
    if (fx.length > 1 || fx.some((e) => e.t === "blur")) return true;
    if (n.type === "text") return !!("curve" in n && n.curve) || (n.strokes?.length ?? 0) > 1;
    return false;
  };

  const own = async (n: Node, l: Level, a: number): Promise<string> => {
    // a frame's own picture leaves out its layers, which stay editable on top of it
    if (pictured(n)) return drawn(n, await tools.layer({ ...n, id: "" }), l, a);
    const flip = "flip" in n ? n.flip : undefined;
    const place = moved({ x: n.x, y: n.y, w: n.w, h: n.h, rotation: n.rotation, flip }, l);
    switch (n.type) {
      case "rect":
      case "frame":
        return shape(n, place, a, boxGeometry(n, k));
      case "ellipse":
        return shape(n, place, a, preset("ellipse"));
      case "line":
        return shape(n, place, a, preset("line"));
      case "path": {
        const [vw, vh] = n.viewBox ?? [n.w, n.h];
        // stretched one way more than the other, its lines are thicker one way too
        const stretch = (n.w * vh) / (n.h * vw || 1);
        const uneven = n.strokes.length > 0 && Math.abs(Math.log(stretch || 1)) > 0.2;
        const how = uneven ? null : n.fills.length ? tools.fills(n) : "whole";
        if (!how) return drawn(n, await tools.layer(n), l, a);
        const geometry = freeform(n.d, [vw, vh], n, k, how === "apart");
        return shape(n, place, a, geometry);
      }
      case "image":
        return image(n, place, l, a);
      case "text": {
        const { box, xml } = await textBox(n, layoutText(tools.measure, n), tools, a, k);
        return `<p:sp><p:nvSpPr>${about(n)}<p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr>${xfrm(moved(turned(n, box), l), k)}${RECT}<a:noFill/>${shadow(n.effects, a, k)}</p:spPr>${xml}</p:sp>`;
      }
      default:
        return "";
    }
  };

  const mixes = (n: Node) =>
    !!n.blend ||
    // inside a turned group a picture of the page would be turned twice
    (n.rotation !== 0 && store.descendants(n.id).some((id) => store.get(id)?.blend));

  // the room a layer's drawing takes in its own space
  const inked = (n: Node): Box => {
    if (n.type !== "text") return { x: 0, y: 0, w: n.w, h: n.h };
    const { lines, width, height } = layoutText(tools.measure, n);
    const x = Math.min(...lines.map((s) => s.pieces[0]?.x ?? 0));
    return { x, y: topOf(n, height), w: width, h: height };
  };
  const cut = (n: Node, frame: Node) => {
    const b = bounds(n, inked(n));
    return b.x < -1 || b.y < -1 || b.x + b.w > frame.w + 1 || b.y + b.h > frame.h + 1;
  };

  const layer = async (n: Node, l: Level, frame?: Node): Promise<string> => {
    const a = l.a * n.opacity;
    if (!n.visible || !a) return "";
    if (mixes(n)) {
      const p = await tools.mixed(n);
      const o = n.parentId ? store.absolute(n.parentId) : { x: 0, y: 0 };
      // it is the page as seen there, opacity and all
      return drawn(n, p, { a: 1, x: l.x - o.x, y: l.y - o.y }, 1, true);
    }
    if (frame && cut(n, frame)) return drawn(n, await tools.layer(n, frame), l, a, true);
    if (n.type !== "group" && n.type !== "frame") return own(n, l, a);
    const local = { ...n, x: 0, y: 0, rotation: 0 } as Node;
    const inner = { a, x: 0, y: 0 };
    const clip = n.type === "frame" && n.clip ? n : undefined;
    const kids = await each(n.id, inner, clip);
    if (!kids) return own(n, l, a);
    const place = moved(turned(n, { x: 0, y: 0, w: n.w, h: n.h }), l);
    const back = n.type === "frame" ? await own(local, inner, a) : "";
    return `<p:grpSp><p:nvGrpSpPr>${about(n)}<p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr>${xfrm(place, k, true)}</p:grpSpPr>${back}${kids}</p:grpSp>`;
  };

  const each = async (parent: string, l: Level, frame?: Node) => {
    let xml = "";
    for (const id of store.childIds(parent)) xml += await layer(store.get(id)!, l, frame);
    return xml;
  };

  const ground: Paint | string = page.background;
  const xml = await each(page.id, { a: 1, ...at });
  return {
    pictures,
    xml: `<p:cSld><p:bg><p:bgPr>${fill(ground, 1, page.w, page.h)}<a:effectLst/></p:bgPr></p:bg><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>${xml}</p:spTree></p:cSld>`,
  };
}

const GREY: Paint = { t: "solid", color: "#e5e5e5" };
