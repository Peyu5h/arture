import { type Rect, readRef, refRect, sameRect, span } from "../a1";
import type { ChartType } from "../specs";
import { all, down, kid, kids, type Node } from "./xml";

export type FoundChart = {
  type: ChartType;
  title: string;
  range: Rect;
  // columns inside it that it does not draw
  skip: number[];
  head: boolean;
  names: boolean;
  // the cell under its corner, how far from it, and its size
  at: { r: number; c: number; dx: number; dy: number };
  size: { w: number; h: number } | { r: number; c: number; dx: number; dy: number };
};
const EMU = 9525;

const kindOf = (plot: Node | undefined): [ChartType, Node] | null => {
  for (const n of plot?.kids ?? []) {
    const name = n.name.replace(/3D(?=Chart)/, "");
    if (name === "barChart") return [kid(n, "barDir")?.at.val === "bar" ? "bars" : "columns", n];
    if (name === "lineChart") return ["line", n];
    if (name === "areaChart") return ["area", n];
    if (name === "pieChart" || name === "doughnutChart") return ["donut", n];
    if (name === "scatterChart") return ["scatter", n];
  }
  return null;
};

// where a chart hangs in a drawing, and the name of the file it is in
export function anchors(
  drawing: Node,
): { rel: string; at: FoundChart["at"]; size: FoundChart["size"] }[] {
  const corner = (n: Node | undefined) => {
    const v = (name: string) => Number(kid(n, name)?.text ?? 0);
    return {
      ...{ r: v("row"), c: v("col") },
      ...{ dx: Math.round(v("colOff") / EMU), dy: Math.round(v("rowOff") / EMU) },
    };
  };
  return (drawing.kids[0]?.kids ?? []).flatMap((n) => {
    const [chart] = all(n, "chart");
    const from = kid(n, "from");
    if (!chart?.at.id || !from) return [];
    const ext = kid(n, "ext");
    const size = ext
      ? { w: Math.round(Number(ext.at.cx) / EMU), h: Math.round(Number(ext.at.cy) / EMU) }
      : corner(kid(n, "to"));
    return [{ rel: chart.at.id, at: corner(from), size }];
  });
}

// a chart that draws one block of cells of the sheet it stands on; others cannot be kept
export function chartOf(root: Node, on: string): Omit<FoundChart, "at" | "size"> | null {
  const chart = down(root, "chartSpace", "chart");
  const found = kindOf(kid(chart, "plotArea"));
  if (!found) return null;
  const [type, group] = found;
  const refs: Rect[] = [];
  let away = false;
  const read = (n: Node | undefined) => {
    const f = n && [...all(n, "f")][0]?.text;
    if (!f) return null;
    const ref = readRef(f.replace(/^\(|\)$/g, ""));
    if (!ref || (ref.sheet !== undefined && ref.sheet !== on)) away = true;
    const b = ref && refRect(ref);
    if (b) refs.push(b);
    return b;
  };
  const series = kids(group, "ser");
  const parts = series.map((s) => ({
    head: read(kid(s, "tx")),
    names: read(kid(s, type === "scatter" ? "xVal" : "cat")),
    values: read(kid(s, type === "scatter" ? "yVal" : "val")),
  }));
  const first = parts[0];
  if (away || !first?.values || !refs.length) return null;
  const range = refs.reduce(span);
  const taken = new Set(
    refs.flatMap((b) => Array.from({ length: b.c1 - b.c0 + 1 }, (_, i) => b.c0 + i)),
  );
  const upright = parts.every((p) => p.values && p.values.c0 === p.values.c1);
  if (!upright) return null;
  const skip = Array.from({ length: range.c1 - range.c0 + 1 }, (_, i) => range.c0 + i);
  if (parts.some((p) => p.names && !sameRect(p.names, first.names ?? p.names))) return null;
  const title = [...(kid(chart, "title") ? all(kid(chart, "title")!, "t") : [])];
  return {
    ...{
      type,
      range,
      skip: skip.filter((c) => !taken.has(c)),
      head: !!first.head,
      names: !!first.names,
    },
    title: title
      .map((t) => t.text)
      .join("")
      .slice(0, 120),
  };
}
