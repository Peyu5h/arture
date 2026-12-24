import { applyOps, type Engine, setFont } from "@arture/engine";
import type { NodeOf } from "@arture/schema";
import { z } from "zod";
import type { SlideBrief } from "../deck";
import { chartStyle } from "../deck-look";
import { issuesOf } from "../live";
import type { Measure } from "../prepare";
import { type Box, chart, type Wide } from ".";

const Colour = z.string().regex(/^#[0-9a-fA-F]{6}$/);
export const DrawChart = z.object({
  x: z.number(),
  y: z.number(),
  w: z.number(),
  h: z.number(),
  mark: z.string().optional().describe("the label of the part to bring out"),
  size: z.number().optional().describe("px of its labels, 28 when left out"),
  color: Colour.optional().describe("the marks"),
  accent: Colour.optional().describe("the marked part"),
  ink: Colour.optional().describe("words and lines"),
});

const rough: Wide = (text, size) => text.length * size * 0.56;
const NAME = "Chart";

// puts the numbers of a slide on its page as one group of real layers. the model says where and
// in which colours; the numbers come from the outline, so none can be mistyped
export function drawChart(
  engine: Engine,
  pageId: string,
  input: unknown,
  { brief, measure }: { brief: SlideBrief; measure?: Measure | undefined },
) {
  const q = DrawChart.safeParse(input);
  if (!q.success) return { ok: false as const, error: q.error.message };
  const { chart: data } = brief.slide;
  if (data.form === "none")
    return { ok: false as const, error: "this slide has no numbers to draw; use its words" };
  const { x, y, w, h, size = 28, mark, ...colours } = q.data;
  if (w < 300 || h < 200)
    return { ok: false as const, error: "a chart needs at least 300 by 200 px" };
  const own = chartStyle(brief.look, brief.ground);
  const style = { ...own, ...colours, font: brief.look.text, size: Math.max(22, size), mark };
  const wide: Wide = (text, px, weight) => {
    if (!measure) return rough(text, px, weight);
    setFont(measure, { text, font: style.font, size: px, weight, color: style.ink });
    return measure.measureText(text).width;
  };
  const made = chart({ data, w, h, style, wide });
  const { store } = engine;
  const old = store
    .childIds(pageId)
    .map((id) => store.get(id)!)
    .find((n): n is NodeOf<"group"> => n.type === "group" && n.name === NAME);
  const ids: Record<string, string> = {};
  const ops: object[] = [
    ...(old ? [{ op: "delete", id: old.id }] : []),
    {
      op: "create",
      id: "tmp_chart",
      type: "group",
      parentId: pageId,
      props: { name: NAME, x, y, w, h },
    },
    ...made.layers.map(({ text, props, ...l }, i) => ({
      op: "create",
      id: `tmp_${i}`,
      parentId: "tmp_chart",
      ...l,
      ...(text !== undefined && { text }),
      props: { name: l.name, ...props },
    })),
  ];
  const errors = [];
  engine.history.beginGroup();
  for (let i = 0; i < ops.length; i += 60)
    errors.push(
      ...applyOps(
        engine,
        { label: "Draw chart", ops: ops.slice(i, i + 60) },
        { origin: "ai", ids, measure },
      ).errors,
    );
  engine.history.endGroup();
  const page = ({ x: bx, y: by, w: bw, h: bh }: Box) => [x + bx, y + by, bw, bh].map(Math.round);
  return {
    ok: errors.length === 0,
    id: ids.tmp_chart,
    // where each value stands on the page, to point at it
    marks: made.marks.map((m) => ({ label: m.label, value: m.value, box: page(m.box) })),
    // too long to stand behind each value
    ...(data.unit.length > 6 && {
      note: `the values are in ${data.unit}; say so beside the title`,
    }),
    ...(errors.length && { errors }),
    issues: issuesOf(engine, pageId, measure),
  };
}
