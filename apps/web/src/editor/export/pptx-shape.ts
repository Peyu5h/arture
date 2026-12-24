import type { Effect, NodeOf, Paint, Stroke } from "@arture/schema";
import { pathSegs, pieces } from "./path";
import { boxPath } from "./shapes";

export type Box = { x: number; y: number; w: number; h: number };
export type Place = Box & { rotation?: number; flip?: NodeOf<"image">["flip"] };

// a page pixel is 1/96 inch, 9525 of the format's units; k is for pages it has no room for
export const emu = (px: number, k: number) => Math.round(px * 9525 * k);
const pct = (v: number) => Math.round(v * 100_000);
const turn = (d: number) => Math.round((((d % 360) + 360) % 360) * 60_000) % 21_600_000;

export function colour(c: string, a = 1) {
  const alpha = c.length === 9 ? (a * parseInt(c.slice(7), 16)) / 255 : a;
  const see = alpha < 1 ? `<a:alpha val="${pct(alpha)}"/>` : "";
  return `<a:srgbClr val="${c.slice(1, 7).toUpperCase()}">${see}</a:srgbClr>`;
}

export function fill(p: Paint | string | undefined, a: number, w: number, h: number) {
  if (typeof p === "string") return `<a:solidFill>${colour(p, a)}</a:solidFill>`;
  if (!p || p.t === "image") return "<a:noFill/>";
  if (p.t === "solid") return fill(p.color, a, w, h);
  // a radial fill runs out to the corners there and to half the long side here
  const reach = p.t === "radial" ? Math.max(w, h) / (Math.hypot(w, h) || 1) : 1;
  const stops = [...p.stops]
    .sort((x, y) => x.o - y.o)
    .map((s) => `<a:gs pos="${pct(s.o * reach)}">${colour(s.c, a)}</a:gs>`);
  const way =
    p.t === "linear"
      ? `<a:lin ang="${turn((p.angle ?? 90) - 90)}" scaled="0"/>`
      : `<a:path path="circle"><a:fillToRect l="50000" t="50000" r="50000" b="50000"/></a:path>`;
  return `<a:gradFill rotWithShape="1"><a:gsLst>${stops.join("")}</a:gsLst>${way}</a:gradFill>`;
}

export function line(s: Stroke | undefined, a: number, k: number, b: Box, round = false) {
  if (!s || s.width <= 0 || s.paint.t === "image") return "<a:ln><a:noFill/></a:ln>";
  const d = (s.dash ?? []).map((v) => pct(v / s.width));
  const on = d.length % 2 ? [...d, ...d] : d;
  const dash = on.flatMap((v, i) => (i % 2 ? [] : [`<a:ds d="${v}" sp="${on[i + 1]}"/>`])).join("");
  return `<a:ln w="${emu(s.width, k)}" cap="${round ? "rnd" : "flat"}">${fill(s.paint, a, b.w, b.h)}${dash && `<a:custDash>${dash}</a:custDash>`}${round ? "<a:round/>" : '<a:miter lim="800000"/>'}</a:ln>`;
}

// the layer's one shadow; more than one, or a blur, is drawn as a picture
export function shadow(effects: Effect[] | undefined, a: number, k: number) {
  const s = effects?.[0];
  if (s?.t !== "shadow") return "";
  const way = turn((Math.atan2(s.y, s.x) * 180) / Math.PI);
  return `<a:effectLst><a:outerShdw blurRad="${emu(s.blur, k)}" dist="${emu(Math.hypot(s.x, s.y), k)}" dir="${way}" algn="ctr" rotWithShape="0">${colour(s.color, a)}</a:outerShdw></a:effectLst>`;
}

export function xfrm(p: Place, k: number, group = false) {
  const flip = `${p.flip?.includes("x") ? ' flipH="1"' : ""}${p.flip?.includes("y") ? ' flipV="1"' : ""}`;
  const rot = p.rotation ? ` rot="${turn(p.rotation)}"` : "";
  const ext = `cx="${emu(p.w, k)}" cy="${emu(p.h, k)}"`;
  const kids = group ? `<a:chOff x="0" y="0"/><a:chExt ${ext}/>` : "";
  return `<a:xfrm${rot}${flip}><a:off x="${emu(p.x, k)}" y="${emu(p.y, k)}"/><a:ext ${ext}/>${kids}</a:xfrm>`;
}

export const preset = (name: string, adj?: number) =>
  `<a:prstGeom prst="${name}"><a:avLst>${adj === undefined ? "" : `<a:gd name="adj" fmla="val ${adj}"/>`}</a:avLst></a:prstGeom>`;

const TAG = { M: "moveTo", L: "lnTo", C: "cubicBezTo", Z: "close" } as const;

// svg path data drawn in a vw by vh box, as a freeform; apart gives every piece its own fill
export function freeform(
  d: string,
  [vw, vh]: readonly [number, number],
  size: { w: number; h: number },
  k: number,
  apart = false,
) {
  const [w, h] = [emu(size.w, k), emu(size.h, k)];
  const at = (p: number[]) =>
    p
      .flatMap((v, i) =>
        i % 2
          ? []
          : [`<a:pt x="${Math.round((v * w) / vw)}" y="${Math.round((p[i + 1]! * h) / vh)}"/>`],
      )
      .join("");
  const segs = pathSegs(d);
  const parts = apart ? pieces(segs) : [segs];
  const xml = parts.map(
    (p) =>
      `<a:path w="${w}" h="${h}">${p.map((s) => (s.c === "Z" ? "<a:close/>" : `<a:${TAG[s.c]}>${at(s.p)}</a:${TAG[s.c]}>`)).join("")}</a:path>`,
  );
  return `<a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="0" t="0" r="r" b="b"/><a:pathLst>${xml.join("")}</a:pathLst></a:custGeom>`;
}

// a box with its corners: a rounded rectangle whose handle still works when they are all alike
export function boxGeometry(n: NodeOf<"rect"> | NodeOf<"frame"> | NodeOf<"image">, k: number) {
  const r = n.radius ?? 0;
  const [a, ...rest] = typeof r === "number" ? [r] : r;
  if (rest.some((v) => v !== a)) return freeform(boxPath(n), [n.w, n.h], n, k);
  const short = Math.min(n.w, n.h);
  return a && short ? preset("roundRect", pct(Math.min(0.5, a / short))) : preset("rect");
}
