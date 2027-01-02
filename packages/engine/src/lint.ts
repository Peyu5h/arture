import type { Node, NodeOf } from "@arture/schema";
import type { DocStore } from "./doc-store";
import {
  type Box,
  behind,
  type Ctx,
  covers,
  hex,
  local,
  mix,
  opaque,
  overlap,
  pageColour,
} from "./ground";
import { isBent } from "./render/bend";
import { inkOf, layoutText, read, topOf } from "./render/text";
import { contrast } from "./resolve";
import { bareEnd, emptyBoxes } from "./space";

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
  | "empty_box"
  | "bare"
  | "repeated"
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
  bare: 1 / 3,
  maxColours: 6,
} as const;

const label = (n: Node) => n.name ?? n.type;

// where the words actually are, when a canvas can measure them: the box they take, and its parts,
// which are the letters of a bent line since most of what is round those is empty
function content(n: NodeOf<"text">, at: Box, ctx?: Ctx) {
  if (!ctx) return { box: at, parts: [at], ink: [], lines: undefined, layout: undefined };
  const l = layoutText(ctx, n);
  const off = topOf(n, l);
  const box = { x: at.x + l.left, y: at.y + off, w: l.width, h: l.height };
  const letters = inkOf(ctx, n).map((b) => ({ ...b, x: at.x + b.x, y: at.y + off + b.y }));
  const turned = (b: Box) => {
    const mid = local(at, -n.rotation, b.x + b.w / 2, b.y + b.h / 2);
    return { ...b, x: mid.x - b.w / 2, y: mid.y - b.h / 2 };
  };
  return {
    // turned or blended type is laid over other type on purpose
    ink: n.rotation || n.blend || n.strokes?.length ? [] : letters,
    box,
    parts: isBent(n) ? letters.map(turned) : [box],
    lines: l.lines.map((x) =>
      read(x)
        .map((p) => p.said ?? p.text)
        .join("")
        .trim(),
    ),
    layout: l,
  };
}

// letters laid just behind the same letters, as the side or shadow of them: only the top ones are read
const underlay = (n: NodeOf<"text">, over: Node | undefined, size: number) =>
  over?.type === "text" &&
  over.parentId === n.parentId &&
  Math.hypot(over.x - n.x, over.y - n.y) < size * 0.1 &&
  over.runs.map((r) => r.text).join("") === n.runs.map((r) => r.text).join("");

export function lint(store: DocStore, pageId: string, ctx?: Ctx): LintIssue[] {
  const page = store.get(pageId);
  if (page?.type !== "page") return [];
  const out: LintIssue[] = [];
  const add = (id: string, kind: LintKind, severity: LintIssue["severity"], message: string) =>
    out.push({ id, kind, severity, message });
  const short = Math.min(page.w, page.h);
  const margin = short * LINT.margin;
  const order = store.descendants(pageId);
  type Said = { id: string; box: Box; parts: Box[]; ink: Box[]; size: number; said: string };
  const texts: Said[] = [];
  const shapes: { id: string; box: Box; rule: boolean; straight: boolean; z: number }[] = [];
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
      // a drawing of several parts has colours of its own
      const part = n.type === "path" && n.parentId !== pageId;
      if ("fills" in n && n.fills[0]?.t === "solid" && !decor && !part)
        colours.add(hex(n.fills[0].color));
      // near an edge without touching it reads as a mistake; touching it reads as a bleed
      const gaps = [at.x, at.y, page.w - at.x - at.w, page.h - at.y - at.h];
      const thin = short * 0.012;
      const rule = n.type === "line" ? Math.abs(n.h) < 2 : Math.min(n.w, n.h) <= thin;
      const straight = n.type === "rect" || (n.type === "image" && !n.mask);
      if (!n.blend && n.opacity > 0.9 && (opaque(n) || (rule && !n.rotation)))
        shapes.push({ id, box: at, rule, straight, z: i });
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
    if (underlay(n, store.get(order[i + 1] ?? ""), size)) return;
    const c = content(n, at, ctx);
    if (decor) return;
    for (const r of n.runs) colours.add(hex(r.color));
    // the words alone, so capitals and dots do not make them different
    const said =
      text
        .toLowerCase()
        .match(/[\p{L}\p{M}\p{N}]+/gu)
        ?.join(" ") ?? "";
    texts.push({ id, box: c.box, parts: c.parts, ink: c.ink, size, said });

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
    const points = isBent(n)
      ? c.parts.map((b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 }))
      : Array.from({ length: rows }, (_, row) =>
          [0.06, 0.28, 0.5, 0.72, 0.94].map((at) => {
            const x = c.box.x + c.box.w * at;
            const y = c.box.y + (c.box.h * (row + 0.5)) / rows;
            return local(c.box, -n.rotation, x, y);
          }),
        ).flat();
    const grounds = points.map((p) => behind(store, order, i, p.x, p.y, pageColour(page, p), ctx));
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
      // the space above and below a line may stick out, its letters may not
      if (
        c.layout.height > n.h + Math.max(2, size * 0.1) ||
        c.layout.lines.some((l) => l.width > n.w + 2)
      )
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
      if (!smaller || !overlap(a.box, b.box)) continue;
      const area = (boxes: Box[]) => boxes.reduce((sum, x) => sum + x.w * x.h, 0);
      const shared = a.ink.reduce((sum, x) => b.ink.reduce((t, y) => t + overlap(x, y), sum), 0);
      const collide = shared > Math.min(area(a.ink), area(b.ink)) * 0.12;
      // the room inside an arc is there to be used
      const round = a.parts.length > 1 || b.parts.length > 1;
      if (collide || (!round && overlap(a.box, b.box) > smaller * 0.15))
        add(
          b.id,
          "text_overlap",
          collide ? "error" : "warn",
          `the letters of ${label(store.get(b.id)!)} ${collide ? "run into" : "come close to"} ${label(store.get(a.id)!)}`,
        );
    }
  for (const said of new Set(texts.map((t) => t.said))) {
    const [, again, third] = texts.filter((t) => t.said === said);
    // three or more is a pattern somebody meant
    if (again && !third && said.includes(" "))
      add(again.id, "repeated", "error", `"${said.slice(0, 40)}" is on the page twice; keep one`);
  }
  for (const box of emptyBoxes(store, page, order, ctx))
    add(
      box.id,
      "empty_box",
      "error",
      `${label(box)} is an empty box; put something in it or delete it`,
    );
  for (const t of texts)
    for (const s of shapes) {
      const upright = s.box.h > s.box.w;
      const through =
        s.rule &&
        t.parts.some(({ x, y, w, h }) => {
          const across = Math.min(x + w, s.box.x + s.box.w) - Math.max(x, s.box.x);
          const down = Math.min(y + h, s.box.y + s.box.h) - Math.max(y, s.box.y);
          return upright
            ? down > h * 0.2 && across > t.size * 0.02
            : across > w * 0.2 && s.box.y > y + h * 0.15 && s.box.y < y + h * 0.85;
        });
      const hides = (part: Box) => covers(store.get(s.id)!, s.box, part, ctx) / t.parts.length;
      const over =
        s.z > order.indexOf(t.id) ? t.parts.reduce((sum, part) => sum + hides(part), 0) : 0;
      if (!through && over < 0.08) continue;
      const what = label(store.get(s.id)!);
      add(
        t.id,
        "covered",
        // a drawn shape in front of part of a huge headline can be the idea; over small type, or
        // with the straight edge of a panel or a photo, it never is. a line along a number
        // can strike out an old price; through words it is a slip
        (through && (upright || !/\d/.test(t.said))) ||
          over > 0.6 ||
          (over > 0.15 && (s.straight || t.size < short * 0.06))
          ? "error"
          : "warn",
        through
          ? `${what} runs through ${label(store.get(t.id)!)}`
          : `${what} covers ${Math.round(over * 100)}% of ${label(store.get(t.id)!)}`,
      );
    }
  const end = bareEnd(store, page, order);
  if (texts.length >= 3 && end.to - end.from > page.h * LINT.bare)
    add(
      pageId,
      "bare",
      "warn",
      `nothing sits between y ${Math.round(end.from)} and ${Math.round(end.to)} of ${page.h}; make the content larger, spread it out or put a picture there`,
    );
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
  const bg = page.background;
  for (const c of typeof bg === "string" ? [bg] : bg.stops.map((s) => s.c)) colours.delete(hex(c));
  if (colours.size > LINT.maxColours)
    add(
      pageId,
      "too_many_colours",
      "warn",
      `${colours.size} colours in use; keep to a palette of ${LINT.maxColours} or fewer`,
    );
  return out;
}

const PLACES = [
  [0.5, 0.5],
  [0.1, 0.2],
  [0.9, 0.2],
  [0.1, 0.8],
  [0.9, 0.8],
] as const;
// the solid colour under a layer, so colour tools can keep text readable: under its centre, or
// near a corner when a photo covers only the middle
export function backdrop(store: DocStore, pageId: string, id: string) {
  const page = store.get(pageId);
  const n = store.get(id);
  if (page?.type !== "page" || !n) return "#ffffff";
  const order = store.descendants(pageId);
  const a = store.absolute(id);
  for (const [u, v] of PLACES) {
    const c = behind(
      store,
      order,
      order.indexOf(id),
      a.x + n.w * u,
      a.y + n.h * v,
      pageColour(page),
    );
    if (c) return c;
  }
}
