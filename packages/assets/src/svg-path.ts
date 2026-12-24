// flattens a one-colour iconify body into a single path, so an icon becomes an editable shape.
// returns null for anything that cannot be one path: colours, gradients, transforms, mixed paint.
export type Mono = { mode: "fill" | "stroke"; d: string; width?: number; evenodd?: boolean };

const SHAPE = /<(path|circle|ellipse|rect|line|polyline|polygon)\b([^>]*?)\/?>/g;
const ATTR = /([\w-]+)="([^"]*)"/g;

function attrs(src: string) {
  const out: Record<string, string> = {};
  for (const [, k, v] of src.matchAll(ATTR)) out[k!] = v!;
  return out;
}

const n = (v: string | undefined) => Number.parseFloat(v ?? "0") || 0;

function arcs(cx: number, cy: number, rx: number, ry: number) {
  return `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
}

// a path may open with a relative move, which means absolute only while it stands alone
const OPENS = /^\s*m\s*(-?(?:\d*\.)?\d+)[\s,]*(-?(?:\d*\.)?\d+)[\s,]*(?=([-.\d])?)/;
const standalone = (d: string) =>
  d.replace(OPENS, (_, x, y, more) => `M${x} ${y}${more ? "l" : ""}`);

function toD(tag: string, a: Record<string, string>) {
  switch (tag) {
    case "path":
      return standalone(a.d ?? "");
    case "circle":
      return arcs(n(a.cx), n(a.cy), n(a.r), n(a.r));
    case "ellipse":
      return arcs(n(a.cx), n(a.cy), n(a.rx), n(a.ry));
    case "rect": {
      const [x, y, w, h] = [n(a.x), n(a.y), n(a.width), n(a.height)];
      const r = Math.min(n(a.rx ?? a.ry), w / 2, h / 2);
      if (!r) return `M${x} ${y}h${w}v${h}h${-w}Z`;
      return `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
    }
    case "line":
      return `M${n(a.x1)} ${n(a.y1)}L${n(a.x2)} ${n(a.y2)}`;
    default: {
      const pts = (a.points ?? "").trim().split(/[\s,]+/);
      const pairs: string[] = [];
      for (let i = 0; i + 1 < pts.length; i += 2) pairs.push(`${pts[i]} ${pts[i + 1]}`);
      return `M${pairs.join("L")}${tag === "polygon" ? "Z" : ""}`;
    }
  }
}

export function toMono(body: string): Mono | null {
  if (/#[0-9a-f]{3,8}\b|rgb\(|url\(|transform=|opacity=|<mask|<clipPath|<use/i.test(body))
    return null;
  const group = attrs(body.match(/<g\b([^>]*)>/)?.[1] ?? "");
  const parts: string[] = [];
  let mode: Mono["mode"] | null = null;
  let width: number | undefined;
  let evenodd = false;
  for (const [, tag, raw] of body.matchAll(SHAPE)) {
    const a = { ...group, ...attrs(raw!) };
    const stroked = a.stroke === "currentColor" && a.fill === "none";
    const m = stroked ? "stroke" : a.fill === "none" ? null : "fill";
    if (!m || (mode && m !== mode)) return null;
    mode = m;
    if (stroked) width = n(a["stroke-width"] ?? "2");
    if (a["fill-rule"] === "evenodd") evenodd = true;
    parts.push(toD(tag!, a));
  }
  if (!mode || !parts.length) return null;
  return { mode, d: parts.join(""), ...(width && { width }), ...(evenodd && { evenodd }) };
}
