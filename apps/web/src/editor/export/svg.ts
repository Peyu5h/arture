import {
  adjustFilter,
  type Engine,
  fitRect,
  gradientLine,
  isBent,
  layoutText,
  sourceSize,
  topOf,
} from "@arture/engine";
import { mirrored, type Node, type NodeOf, type Paint } from "@arture/schema";
import { blobs, LOCAL_PREFIX } from "@/lib/blobs";
import { fallbackFiles, fontFiles } from "@/lib/font-files";
import { images } from "@/lib/images";
import { FALLBACK_FAMILIES } from "@/lib/indic-fonts";
import { tintOf } from "@/lib/tinted";
import { dataUrl, type Out } from "./files";
import { boxPath, ellipsePath } from "./shapes";

const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const num = (v: number) => String(Math.round(v * 1000) / 1000);

// #rrggbbaa is not understood by every svg reader, so alpha moves to its own attribute
function colour(attr: "fill" | "stroke" | "stop-color" | "flood-color", c: string) {
  if (c.length !== 9) return `${attr}="${c}"`;
  const a = parseInt(c.slice(7), 16) / 255;
  const op = attr.endsWith("-color") ? attr.replace("-color", "-opacity") : `${attr}-opacity`;
  return `${attr}="${c.slice(0, 7)}" ${op}="${num(a)}"`;
}

async function imageHref(ref: string) {
  // another colour is not in the file, only on the canvas
  if (tintOf(ref)) return ((await images.load(ref)) as HTMLCanvasElement).toDataURL("image/png");
  try {
    const blob = ref.startsWith(LOCAL_PREFIX)
      ? (await blobs.get(ref.slice(LOCAL_PREFIX.length)))?.blob
      : await (await fetch(ref)).blob();
    return blob ? await dataUrl(blob) : ref;
  } catch {
    return ref;
  }
}

export async function svgPage(engine: Engine, pageId: string, name: string): Promise<Out> {
  const page = engine.store.get(pageId) as NodeOf<"page">;
  await images.ready(engine);
  const measure = document.createElement("canvas").getContext("2d")!;
  const defs: string[] = [];
  const fonts = new Map<string, string>();
  const hrefs = new Map<string, Promise<string>>();
  let uid = 0;
  const id = (p: string) => `${p}${++uid}`;

  const paint = (attr: "fill" | "stroke", p: Paint | string, w: number, h: number) => {
    if (typeof p === "string") return colour(attr, p);
    if (p.t === "solid") return colour(attr, p.color);
    if (p.t === "image") return null;
    const g = id("g");
    const stops = p.stops.map((s) => `<stop offset="${num(s.o)}" ${colour("stop-color", s.c)}/>`);
    if (p.t === "linear") {
      const l = gradientLine(p, w, h);
      defs.push(
        `<linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="${num(l.x1)}" y1="${num(l.y1)}" x2="${num(l.x2)}" y2="${num(l.y2)}">${stops.join("")}</linearGradient>`,
      );
    } else
      defs.push(
        `<radialGradient id="${g}" gradientUnits="userSpaceOnUse" cx="${num(w / 2)}" cy="${num(h / 2)}" r="${num(Math.max(w, h) / 2)}">${stops.join("")}</radialGradient>`,
      );
    return `${attr}="url(#${g})"`;
  };

  // one element per fill and per stroke, in the renderer's order
  const shape = (
    d: string,
    n: { fills: Paint[]; strokes: NodeOf<"rect">["strokes"] },
    w: number,
    h: number,
    extra = "",
  ) => {
    const out: string[] = [];
    for (const f of n.fills) {
      const a = paint("fill", f, w, h);
      if (a) out.push(`<path d="${d}" ${a}${extra}/>`);
    }
    for (const s of n.strokes) {
      const a = paint("stroke", s.paint, w, h);
      const dash = s.dash?.length ? ` stroke-dasharray="${s.dash.map(num).join(" ")}"` : "";
      if (a && s.width > 0)
        out.push(`<path d="${d}" fill="none" ${a} stroke-width="${num(s.width)}"${dash}${extra}/>`);
    }
    return out.join("");
  };

  const effects = (n: Node) => {
    if (!n.effects?.length) return "";
    const f = id("f");
    const parts: string[] = [];
    const merge: string[] = [];
    for (const e of n.effects)
      if (e.t === "shadow") {
        const r = id("s");
        parts.push(
          `<feGaussianBlur in="SourceAlpha" stdDeviation="${num(e.blur / 2)}"/><feOffset dx="${num(e.x)}" dy="${num(e.y)}" result="${r}o"/><feFlood ${colour("flood-color", e.color)}/><feComposite in2="${r}o" operator="in" result="${r}"/>`,
        );
        merge.push(`<feMergeNode in="${r}"/>`);
      }
    const blur = n.effects.reduce((s, e) => (e.t === "blur" ? s + e.r : s), 0);
    const src = blur
      ? `<feGaussianBlur in="SourceGraphic" stdDeviation="${num(blur)}" result="b"/>`
      : "";
    defs.push(
      `<filter id="${f}" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB">${src}${parts.join("")}<feMerge>${merge.join("")}<feMergeNode in="${blur ? "b" : "SourceGraphic"}"/></feMerge></filter>`,
    );
    return ` filter="url(#${f})"`;
  };

  const text = (n: NodeOf<"text">) => {
    const layout = layoutText(measure, n);
    const top = topOf(n, layout);
    // only a whole text element can turn, so a bent line is one for every letter
    const tag = isBent(n) ? "text" : "tspan";
    const spans: string[] = [];
    const marks: string[] = [];
    for (const line of layout.lines) {
      const outlines: string[] = [];
      for (const p of line.pieces) {
        const r = p.run;
        const files = [
          ...fontFiles(r.font, r.weight, !!r.italic, p.text).map((f) => ({ ...f, family: r.font })),
          ...fallbackFiles(p.text),
        ];
        for (const f of files)
          fonts.set(
            `${f.family}|${f.url}`,
            `font-weight:${f.weight};font-style:${f.italic ? "italic" : "normal"}${f.range ? `;unicode-range:${f.range}` : ""}`,
          );
        const y = top + line.baseline + (p.y ?? 0);
        const turn = p.turn
          ? ` transform="rotate(${num((p.turn * 180) / Math.PI)} ${num(p.x)} ${num(y)})"`
          : "";
        if (r.underline)
          marks.push(
            `<rect x="${num(p.x)}" y="${num(y + r.size * 0.1)}" width="${num(p.w)}" height="${num(Math.max(1, r.size / 16))}" ${colour("fill", r.color)}${turn}/>`,
          );
        if (/^\s+$/.test(p.text)) continue;
        const family = [r.font, ...FALLBACK_FAMILIES].map((f) => `'${f}'`).join(", ");
        const style = `font-family="${esc(family)}, sans-serif" font-size="${num(r.size)}" font-weight="${r.weight}"${r.italic ? ' font-style="italic"' : ""}${r.spacing ? ` letter-spacing="${num(r.spacing)}"` : ""}`;
        const span = (look: string) =>
          `<${tag} x="${num(p.x)}" y="${num(y)}" ${style} ${look}${turn}>${esc(p.text)}</${tag}>`;
        spans.push(span(colour("fill", r.color)));
        for (const s of n.strokes ?? [])
          if (s.paint.t === "solid" && s.width > 0)
            outlines.push(
              span(
                `fill="none" ${colour("stroke", s.paint.color)} stroke-width="${num(s.width)}" stroke-linejoin="round"`,
              ),
            );
      }
      spans.push(...outlines);
    }
    const all = spans.join("");
    return `${tag === "text" ? all : `<text xml:space="preserve">${all}</text>`}${marks.join("")}`;
  };

  const own = async (n: Node): Promise<string> => {
    switch (n.type) {
      case "rect":
      case "frame":
        return shape(boxPath(n), n, n.w, n.h);
      case "ellipse":
        return shape(ellipsePath(n.w, n.h), n, n.w, n.h);
      case "line":
        return shape(`M0 0L${n.w} ${n.h}`, { fills: [], strokes: n.strokes }, n.w, n.h);
      case "path": {
        const [vw, vh] = n.viewBox ?? [n.w, n.h];
        const body = shape(
          n.d,
          n,
          vw,
          vh,
          ` fill-rule="${n.fillRule}" stroke-linecap="round" stroke-linejoin="round"`,
        );
        return n.viewBox
          ? `<g transform="scale(${num(n.w / vw)} ${num(n.h / vh)})">${body}</g>`
          : body;
      }
      case "image": {
        const href = hrefs.get(n.asset) ?? imageHref(n.asset);
        hrefs.set(n.asset, href);
        const fit =
          n.fit === "fill" ? "none" : n.fit === "fit" ? "xMidYMid meet" : "xMidYMid slice";
        const c = id("c");
        defs.push(
          `<clipPath id="${c}">${n.mask ? `<path d="${n.mask}" transform="scale(${num(n.w / 100)} ${num(n.h / 100)})"/>` : `<path d="${boxPath(n)}"/>`}</clipPath>`,
        );
        const src = n.fit === "crop" && n.crop ? images.get(n.asset) : undefined;
        const size = src ? sourceSize(src) : { w: 0, h: 0 };
        if (n.crop && size.w) {
          // the whole photo scaled and shifted so the cropped part lands in the box
          const r = fitRect(size.w, size.h, n.w, n.h, "crop", n.crop);
          const k = n.w / r.sw;
          return `<g clip-path="url(#${c})"><image href="${esc(await href)}" x="${num(-r.sx * k)}" y="${num(-r.sy * k)}" width="${num(size.w * k)}" height="${num(size.h * k)}" preserveAspectRatio="none"/></g>`;
        }
        return `<image href="${esc(await href)}" width="${num(n.w)}" height="${num(n.h)}" preserveAspectRatio="${fit}" clip-path="url(#${c})"/>`;
      }
      case "text":
        return text(n);
      default:
        return "";
    }
  };

  const node = async (n: Node): Promise<string> => {
    if (!n.visible) return "";
    const t = `translate(${num(n.x + n.w / 2)} ${num(n.y + n.h / 2)})${n.rotation ? ` rotate(${num(n.rotation)})` : ""} translate(${num(-n.w / 2)} ${num(-n.h / 2)})`;
    const op = n.opacity < 1 ? ` opacity="${num(n.opacity)}"` : "";
    const mix = n.blend ? ` style="mix-blend-mode:${n.blend}"` : "";
    const fx = effects(n);
    let body = await own(n);
    const [sx, sy] = mirrored(n);
    if (sx < 0 || sy < 0)
      body = `<g transform="translate(${num((n.w * (1 - sx)) / 2)} ${num((n.h * (1 - sy)) / 2)}) scale(${sx} ${sy})">${body}</g>`;
    const tones = n.type === "image" ? adjustFilter(n.adjust) : "";
    if (tones) body = `<g style="filter:${tones}">${body}</g>`;
    if (fx) body = `<g${fx}>${body}</g>`;
    if (n.type === "frame" || n.type === "group") {
      let kids = (
        await Promise.all(engine.store.childIds(n.id).map((c) => node(engine.store.get(c)!)))
      ).join("");
      if (n.type === "frame" && n.clip) {
        const c = id("c");
        defs.push(
          `<clipPath id="${c}"><rect width="${num(n.w)}" height="${num(n.h)}"/></clipPath>`,
        );
        kids = `<g clip-path="url(#${c})">${kids}</g>`;
      }
      body += kids;
    }
    return `<g transform="${t}"${op}${mix}>${body}</g>`;
  };

  const ground = paint("fill", page.background, page.w, page.h);
  const clip = id("c");
  defs.push(`<clipPath id="${clip}"><rect width="${page.w}" height="${page.h}"/></clipPath>`);
  const kids = await Promise.all(
    engine.store.childIds(pageId).map((c) => node(engine.store.get(c)!)),
  );
  const faces = await Promise.all(
    [...fonts].map(async ([key, face]) => {
      const [family, url] = key.split("|") as [string, string];
      const src = await fetch(url)
        .then((r) => r.blob())
        .then(dataUrl)
        .catch(() => url);
      return `@font-face{font-family:"${family}";src:url(${src}) format("woff2");${face}}`;
    }),
  );
  const style = faces.length ? `<style>${faces.join("")}</style>` : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${page.w}" height="${page.h}" viewBox="0 0 ${page.w} ${page.h}">${style}<defs>${defs.join("")}</defs><rect width="${page.w}" height="${page.h}" ${ground}/><g clip-path="url(#${clip})">${kids.join("")}</g></svg>`;
  return { name: `${name}.svg`, blob: new Blob([svg], { type: "image/svg+xml" }) };
}
