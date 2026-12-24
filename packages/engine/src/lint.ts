import type { Node, NodeOf } from "@arture/schema";
import type { DocStore } from "./doc-store";
import { layoutText } from "./render/text";
import { contrast } from "./resolve";

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Box = { x: number; y: number; w: number; h: number };

export type LintKind =
  | "off_page"
  | "empty_text"
  | "tiny_text"
  | "small_text"
  | "low_contrast"
  | "overflow"
  | "orphan"
  | "tight_margin"
  | "text_overlap"
  | "covered"
  | "too_many_fonts"
  | "weak_hierarchy"
  | "too_many_colours";

export interface LintIssue {
  id: string;
  kind: LintKind;
  severity: "error" | "warn";
  message: string;
}

// thresholds as fractions of the page's short side, so every format is judged alike
export const LINT = {
  margin: 0.045,
  minText: 1 / 60,
  smallText: 0.022,
  largeText: 0.035,
  decorative: 0.35,
  maxFonts: 3,
  maxColours: 6,
} as const;

const label = (n: Node) => n.name ?? n.type;
const hex = (c: string) => c.slice(0, 7).toLowerCase();
const inside = (b: Box, x: number, y: number) =>
  x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
const overlap = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

function mix(fg: string, bg: string, a: number) {
  const ch = (s: string, i: number) => Number.parseInt(s.slice(i, i + 2), 16);
  return `#${[1, 3, 5]
    .map((i) => Math.round(ch(fg, i) * a + ch(bg, i) * (1 - a)))
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("")}`;
}

// a page point in the layer's own straightened frame, since layers turn about their centre
function local(b: Box, degrees: number, x: number, y: number) {
  if (!degrees) return { x, y };
  const r = (-degrees * Math.PI) / 180;
  const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
  const [dx, dy] = [x - cx, y - cy];
  return {
    x: cx + dx * Math.cos(r) - dy * Math.sin(r),
    y: cy + dx * Math.sin(r) + dy * Math.cos(r),
  };
}

const average = (cs: string[]) => cs.reduce((a, c, i) => mix(c, a, 1 / (i + 1)));

// the colour drawn under a point: the topmost filled shape before the text, else the page.
// null when a photo or the ragged part of a path is there, since only looking can tell
function behind(
  store: DocStore,
  order: string[],
  upTo: number,
  px: number,
  py: number,
  page: string,
): string | null {
  for (let i = upTo - 1; i >= 0; i--) {
    const n = store.get(order[i]!)!;
    if (!n.visible) continue;
    const at = store.absolute(n.id);
    const b = { x: at.x, y: at.y, w: n.w, h: n.h };
    const { x, y } = local(b, n.rotation, px, py);
    if (!inside(b, x, y)) continue;
    if (n.type === "image") {
      if (n.opacity > 0.2) return null;
      continue;
    }
    if (n.opacity < 0.9 || n.blend) continue;
    if (n.type !== "rect" && n.type !== "frame" && n.type !== "ellipse" && n.type !== "path")
      continue;
    const fill = n.fills[0];
    const colours =
      fill?.t === "solid"
        ? [fill.color]
        : fill?.t === "linear" || fill?.t === "radial"
          ? fill.stops.map((s) => s.c)
          : [];
    // see-through paint lets whatever is under it decide
    if (!colours.length || colours.some((c) => c.length > 7)) continue;
    // any shape is likely filled near its middle
    const middle = { x: b.x + b.w * 0.2, y: b.y + b.h * 0.2, w: b.w * 0.6, h: b.h * 0.6 };
    if (n.type === "path" && !inside(middle, x, y)) return null;
    if (n.type === "ellipse") {
      const dx = (x - b.x - b.w / 2) / (b.w / 2);
      const dy = (y - b.y - b.h / 2) / (b.h / 2);
      if (dx * dx + dy * dy > 1) continue;
    }
    return average(colours.map(hex));
  }
  return hex(page);
}

// the box the words actually take, when a canvas can measure them
function content(n: NodeOf<"text">, at: Box, ctx?: Ctx) {
  if (!ctx) return { box: at, lines: undefined, layout: undefined };
  const l = layoutText(ctx, n);
  const off =
    n.valign === "middle" ? (n.h - l.height) / 2 : n.valign === "bottom" ? n.h - l.height : 0;
  const left = Math.min(...l.lines.map((x) => x.pieces[0]?.x ?? 0));
  return {
    box: { x: at.x + left, y: at.y + off, w: l.width, h: l.height },
    lines: l.lines.map((x) =>
      x.pieces
        .map((p) => p.text)
        .join("")
        .trim(),
    ),
    layout: l,
  };
}

export function lint(store: DocStore, pageId: string, ctx?: Ctx): LintIssue[] {
  const page = store.get(pageId);
  if (page?.type !== "page") return [];
  const out: LintIssue[] = [];
  const add = (id: string, kind: LintKind, severity: LintIssue["severity"], message: string) =>
    out.push({ id, kind, severity, message });
  const short = Math.min(page.w, page.h);
  const margin = short * LINT.margin;
  const order = store.descendants(pageId);
  const texts: { id: string; box: Box; size: number }[] = [];
  const shapes: { id: string; box: Box; rule: boolean; z: number }[] = [];
  const fonts = new Set<string>();
  const colours = new Set<string>();

  order.forEach((id, i) => {
    const n = store.get(id)!;
    if (!n.visible) return;
    const a = store.absolute(id);
    const at = { x: a.x, y: a.y, w: n.w, h: n.h };
    if (at.x + at.w <= 0 || at.y + at.h <= 0 || at.x >= page.w || at.y >= page.h) {
      add(id, "off_page", "error", `${label(n)} is outside the page`);
      return;
    }
    const decor = n.opacity < LINT.decorative;
    if (n.type !== "text") {
      if ("fills" in n && n.fills[0]?.t === "solid" && !decor) colours.add(hex(n.fills[0].color));
      // near an edge without touching it reads as a mistake; touching it reads as a bleed
      const gaps = [at.x, at.y, page.w - at.x - at.w, page.h - at.y - at.h];
      const rule = n.type === "line" ? Math.abs(n.h) < 2 : n.h <= short * 0.008;
      const solid =
        n.type === "image" ||
        ((n.type === "rect" || n.type === "ellipse") &&
          n.fills[0]?.t === "solid" &&
          n.fills[0].color.length < 8);
      if (!n.rotation && !n.blend && n.opacity > 0.9 && (rule || solid))
        shapes.push({ id, box: at, rule, z: i });
      const spans = at.w >= page.w * 0.9 || at.h >= page.h * 0.9;
      if (!decor && !spans && gaps.some((g) => g > 1 && g < margin / 2))
        add(
          id,
          "tight_margin",
          "warn",
          `${label(n)} sits ${Math.round(Math.min(...gaps.filter((g) => g > 1)))}px from the edge; bleed it off the page or keep ${Math.round(margin)}px`,
        );
      return;
    }
    const text = n.runs
      .map((r) => r.text)
      .join("")
      .trim();
    if (!text) {
      add(id, "empty_text", "error", "text is empty");
      return;
    }
    const size = Math.max(...n.runs.map((r) => r.size));
    for (const r of n.runs) fonts.add(r.font);
    const c = content(n, at, ctx);
    if (decor) return;
    for (const r of n.runs) colours.add(hex(r.color));
    texts.push({ id, box: c.box, size });

    const min = n.runs.reduce((m, r) => Math.min(m, r.size), Number.POSITIVE_INFINITY);
    if (min < Math.max(12, short * LINT.minText))
      add(
        id,
        "tiny_text",
        "error",
        `${min}px text is too small for a ${page.w} by ${page.h} page; use at least ${Math.round(Math.max(12, short * LINT.minText))}px`,
      );
    else if (min < short * LINT.smallText)
      add(
        id,
        "small_text",
        "warn",
        `${min}px text is hard to read here; ${Math.round(short * LINT.smallText)}px or more`,
      );

    // along every line, not only the middle: type often starts on one colour and ends on another
    const rows = Math.min(6, c.lines?.length ?? 1);
    const grounds = Array.from({ length: rows }, (_, row) =>
      [0.06, 0.28, 0.5, 0.72, 0.94].map((at) => {
        const x = c.box.x + c.box.w * at;
        const y = c.box.y + (c.box.h * (row + 0.5)) / rows;
        const p = local(c.box, -n.rotation, x, y);
        return behind(store, order, i, p.x, p.y, page.background);
      }),
    ).flat();
    for (const r of n.runs) {
      // outlined or see-through letters are not judged by their fill
      if (r.color.length > 7 || n.blend) break;
      const large =
        r.size >= short * LINT.largeText || (r.weight >= 700 && r.size >= short * 0.026);
      const need = large ? 3 : 4.5;
      const poor = grounds.flatMap((bg) => {
        const ratio = bg ? contrast(mix(hex(r.color), bg, n.opacity), bg) : need;
        return bg && ratio < need ? [{ bg, ratio }] : [];
      });
      const worst = poor.sort((a, b) => a.ratio - b.ratio)[0];
      if (!worst) continue;
      const part = poor.length < grounds.length ? "part of " : "";
      add(
        id,
        "low_contrast",
        "error",
        `${part}"${r.text.slice(0, 24)}" has contrast ${worst.ratio.toFixed(1)} on ${worst.bg}; needs ${need}`,
      );
      break;
    }
    if (c.layout && c.lines) {
      const { box } = c;
      const bleeds = box.x < 0 || box.y < 0 || box.x + box.w > page.w || box.y + box.h > page.h;
      if (c.layout.height > n.h + 2 || c.layout.lines.some((l) => l.width > n.w + 2))
        add(
          id,
          "overflow",
          // running off the page is usually meant
          bleeds ? "warn" : "error",
          `${label(n)} does not fit its box; enlarge the box or reduce the size`,
        );
      const last = c.lines[c.lines.length - 1] ?? "";
      if (
        c.lines.length > 1 &&
        text.split(/\s+/).length > 3 &&
        !/\s/.test(last) &&
        !text.includes("\n")
      )
        add(
          id,
          "orphan",
          "warn",
          `"${last}" sits alone on the last line; widen the box or shorten the line`,
        );
    }
    const gaps = [c.box.x, c.box.y, page.w - c.box.x - c.box.w, page.h - c.box.y - c.box.h];
    if (gaps.some((g) => g < margin))
      add(
        id,
        "tight_margin",
        "warn",
        `${label(n)} is ${Math.round(Math.max(0, Math.min(...gaps)))}px from the edge; keep ${Math.round(margin)}px`,
      );
  });

  for (let i = 0; i < texts.length; i++)
    for (let j = i + 1; j < texts.length; j++) {
      const [a, b] = [texts[i]!, texts[j]!];
      const smaller = Math.min(a.box.w * a.box.h, b.box.w * b.box.h);
      if (smaller && overlap(a.box, b.box) > smaller * 0.15)
        add(
          b.id,
          "text_overlap",
          "warn",
          `${label(store.get(b.id)!)} overlaps ${label(store.get(a.id)!)}`,
        );
    }
  for (const t of texts)
    for (const s of shapes) {
      const { x, y, w, h } = t.box;
      const across = Math.min(x + w, s.box.x + s.box.w) - Math.max(x, s.box.x);
      const through =
        s.rule && across > w * 0.2 && s.box.y > y + h * 0.15 && s.box.y < y + h * 0.85;
      const over = s.z > order.indexOf(t.id) ? overlap(t.box, s.box) / (w * h || 1) : 0;
      if (!through && over < 0.08) continue;
      const what = label(store.get(s.id)!);
      add(
        t.id,
        "covered",
        over > 0.6 ? "error" : "warn",
        through
          ? `${what} runs through ${label(store.get(t.id)!)}`
          : `${what} covers ${Math.round(over * 100)}% of ${label(store.get(t.id)!)}`,
      );
    }
  if (fonts.size > LINT.maxFonts)
    add(
      pageId,
      "too_many_fonts",
      "warn",
      `${fonts.size} font families (${[...fonts].join(", ")}); use ${LINT.maxFonts} or fewer`,
    );
  // the headline against the median of everything else
  const sizes = texts.map((t) => t.size).sort((a, b) => a - b);
  const rest = sizes.slice(0, -1);
  if (
    sizes.length >= 3 &&
    sizes[sizes.length - 1]! < rest[Math.floor((rest.length - 1) / 2)]! * 1.6
  )
    add(
      pageId,
      "weak_hierarchy",
      "warn",
      "the largest text is not clearly bigger than the rest; make the headline at least 1.6 times the body",
    );
  colours.delete(hex(page.background));
  if (colours.size > LINT.maxColours)
    add(
      pageId,
      "too_many_colours",
      "warn",
      `${colours.size} colours in use; keep to a palette of ${LINT.maxColours} or fewer`,
    );
  return out;
}

// the solid colour under a layer's centre, so colour tools can keep text readable
export function backdrop(store: DocStore, pageId: string, id: string) {
  const page = store.get(pageId);
  const n = store.get(id);
  if (page?.type !== "page" || !n) return "#ffffff";
  const order = store.descendants(pageId);
  const a = store.absolute(id);
  return behind(store, order, order.indexOf(id), a.x + n.w / 2, a.y + n.h / 2, page.background);
}
