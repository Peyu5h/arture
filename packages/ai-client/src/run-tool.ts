import { choose, entries, SHAPES } from "@arture/assets";
import { tinted } from "@arture/assets/tint";
import { applyAll, type Engine, folded, outline } from "@arture/engine";
import {
  AddElement,
  ApplyFonts,
  ApplyPalette,
  DesignKitInput,
  FindElements,
  type NodeOf,
  type Op,
} from "@arture/schema";
import {
  applyPairing,
  brandPalette,
  designKit,
  PAIRINGS,
  PALETTES,
  restyle,
  SCALE,
} from "@arture/templates";
import { z } from "zod";
import { AskUser } from "./ask";
import { issuesOf, liveBatch } from "./live";
import type { Drawing, Host } from "./prepare";
import { layerOf } from "./retry";
import { SKILLS } from "./skills";
import { LoadSkill, ShowPlan } from "./tools";

const OnPage = z.looseObject({ page: z.string() });
const SHAPE_ENTRIES = entries({ v: 1, sets: [], items: [] });

function shapeOf(name: string): Drawing | undefined {
  const s = SHAPES.find((x) => x.name === name);
  return s && { d: s.d, box: [100, 100], evenodd: s.evenodd ?? false, stroke: s.stroke ? 4 : 0 };
}
// a shape as the agent is told of it: when to use it, and that it takes the colour it is given
export function shapeHint(name: string) {
  return { name, use: SHAPES.find((s) => s.name === name)!.use, colours: "any" as const };
}

// the words on a page by layer, largest first, so a change to the names or the date reaches
// every page they are on
function words(engine: Engine, pageId: string) {
  const texts = outline(engine.store, pageId).filter((i) => i.text);
  const top = texts.sort((a, b) => b.size! - a.size!).slice(0, 20);
  return Object.fromEntries(top.map((i) => [i.id, i.text]));
}

// the agent's tools run where the document lives (the browser, or node in evals); results go
// back to the model, so errors are readable text. measure lets lint use real text widths
export function runTool(
  engine: Engine,
  open: string,
  name: string,
  input: unknown,
  host: Host = {},
) {
  const { measure } = host;
  const named = OnPage.safeParse(input).data?.page;
  const pageId = named ? layerOf(engine, named) : open;
  if (!pageId || engine.store.get(pageId)?.type !== "page")
    return { ok: false as const, error: named ? `no page "${named}"` : "no page is open" };
  const issues = () => issuesOf(engine, pageId, measure);
  const parse = <T extends z.ZodType>(schema: T) => {
    const r = schema.safeParse(input);
    return r.success
      ? ({ ok: true, data: r.data } as const)
      : ({ ok: false, error: r.error.message } as const);
  };
  const apply = (label: string, ops: Op[]) => {
    // nothing to restyle yet is fine: the layers made next can still use the choice
    if (!ops.length) return { ok: true, applied: 0, ids: {}, errors: [], issues: issues() };
    const r = applyAll(engine, { label, ops }, { origin: "ai" });
    return {
      ok: r.errors.length === 0,
      applied: r.applied,
      ids: r.ids,
      errors: r.errors,
      issues: issues(),
    };
  };

  if (name === "read_doc") {
    const { w, h, ...page } = engine.store.get(pageId) as NodeOf<"page">;
    const items = folded(outline(engine.store, pageId), new Set(engine.selected));
    const ids = new Set(items.map((i) => i.id));
    const pages = engine.store
      .pages()
      .map(({ id }) => ({ id, ...(id !== pageId && { words: words(engine, id) }) }));
    return {
      pageId,
      page: { w, h, background: page.background },
      ...(pages.length > 1 && { pages }),
      selected: engine.selected.filter((id) => ids.has(id)),
      items,
      issues: issues(),
    };
  }
  if (name === "load_skill") {
    const q = parse(LoadSkill);
    return q.ok ? { ok: true as const, guide: SKILLS[q.data.id].body } : q;
  }
  if (name === "show_plan") {
    const q = parse(ShowPlan);
    return q.ok ? { ok: true as const, shown: true } : q;
  }
  // the browser answers from the user; evals and headless runs take the recommended option
  if (name === "ask_user") {
    const q = parse(AskUser);
    if (!q.ok) return q;
    const answers = q.data.questions.map(({ q: text, kind, options = [], recommended = 0 }) => {
      const pick = options[recommended] ?? options[0] ?? "you decide";
      return { q: text, a: kind === "many" ? [pick] : pick };
    });
    return { ok: true as const, answers };
  }
  if (name === "apply_ops") return liveBatch(engine, pageId, host).finish(input);
  if (name === "design_kit") {
    const q = parse(DesignKitInput);
    if (!q.ok) return q;
    const page = engine.store.get(pageId);
    const short = page ? Math.min(page.w, page.h) : 1080;
    const sizes = Object.fromEntries(
      Object.entries(SCALE).map(([k, f]) => [k, Math.round(f * short)]),
    );
    return { ok: true as const, ...designKit(q.data.query, q.data.script), sizes };
  }
  if (name === "apply_palette") {
    const q = parse(ApplyPalette);
    if (!q.ok) return q;
    const p = q.data.colors
      ? brandPalette(q.data.colors)
      : PALETTES.find((x) => x.id === q.data.id);
    if (!p)
      return {
        ok: false as const,
        error: q.data.id
          ? `no palette "${q.data.id}"; use design_kit`
          : "give a palette id from design_kit or the brand colours",
      };
    return apply(`Colours: ${p.name}`, restyle(engine.store, pageId, p));
  }
  if (name === "apply_fonts") {
    const q = parse(ApplyFonts);
    if (!q.ok) return q;
    const p = PAIRINGS.find((x) => x.id === q.data.id);
    if (!p) return { ok: false as const, error: `no pairing "${q.data.id}"; use design_kit` };
    return apply(`Fonts: ${p.name}`, applyPairing(engine.store, pageId, p, measure));
  }
  if (name === "find_elements") {
    const q = parse(FindElements);
    if (!q.ok) return q;
    const hits = choose(SHAPE_ENTRIES, q.data.query, { limit: q.data.limit });
    return { ok: true as const, shapes: hits.map((e) => shapeHint(e.name)) };
  }
  if (name === "add_element") {
    const q = parse(AddElement);
    if (!q.ok) return q;
    const { name: shape, color, opacity = 1, rotation = 0, x, y, w, h } = q.data;
    const art = shapeOf(shape) ?? host.drawing?.(shape);
    if (!art) return { ok: false as const, error: `nothing named "${shape}"; use find_elements` };
    const box = { name: shape[0]!.toUpperCase() + shape.slice(1), x, y, w, h, rotation, opacity };
    const paint = { t: "solid" as const, color };
    const op = { op: "create" as const, id: "tmp_element", parentId: pageId };
    const asset = "asset" in art && (art.from ? tinted(art.asset, color, art.from) : art.asset);
    return apply(`Add ${shape}`, [
      "asset" in art
        ? { ...op, type: "image", props: { ...box, asset, fit: "fit" } }
        : {
            ...op,
            type: "path",
            props: {
              ...box,
              d: art.d,
              viewBox: art.box,
              fillRule: art.evenodd ? "evenodd" : "nonzero",
              fills: art.stroke ? [] : [paint],
              strokes: art.stroke ? [{ paint, width: art.stroke }] : [],
            },
          },
    ]);
  }
  return { ok: false as const, error: `unknown tool ${name}` };
}
