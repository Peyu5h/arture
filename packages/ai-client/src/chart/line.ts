import { type Chart, fill, type Input, type Layer, text, tone, written } from "./parts";
import { linePath, ticks } from "./scale";

// lines over a quiet scale; the values that matter are written at their points
export function lines({ data, w, h, style: s, wide }: Input): Chart {
  const { labels, series, unit } = data;
  const layers: Layer[] = [];
  const marks: Chart["marks"] = [];
  const all = series.flatMap((r) => r.values);
  const scale = ticks(Math.min(...all), Math.max(...all));
  const many = series.length > 1;
  const own = Math.max(
    0,
    series.findIndex((r) => r.name === s.mark),
  );
  const big = Math.round(s.size * 1.5);
  const right = many ? Math.max(...series.map((r) => wide(r.name, s.size, 700))) + 28 : 0;
  const pad = Math.max(...labels.map((l) => wide(l, s.size, 500))) / 2;
  const plot = { x: 0, y: big * 1.7, w: w - right, h: h - big * 1.7 - s.size * 2.2 };
  // the scale stands in the margin the first name leaves
  const left = Math.max(
    pad,
    ...scale.at.map((v) => wide(written(v, unit), s.size * 0.8, 400) + 20),
  );
  const X = (i: number) => left + (i * (plot.w - left - (many ? 14 : pad))) / (labels.length - 1);
  const Y = (v: number) => plot.y + plot.h - ((v - scale.lo) / (scale.hi - scale.lo)) * plot.h;
  for (const v of scale.at) {
    layers.push({
      type: "rect",
      name: `Scale ${v}`,
      props: { x: 0, y: Y(v), w: plot.w, h: 2, ...fill(s.ink, v === scale.lo ? 0.9 : 0.18) },
    });
    layers.push(
      text(
        `Scale ${written(v, unit)}`,
        written(v, unit),
        { x: 0, y: Y(v) - s.size * 1.05, w: left - 8, h: s.size },
        s,
        { size: s.size * 0.8, weight: 400, opacity: 0.75 },
      ),
    );
  }
  const ends = spread(
    series.map((r) => Y(r.values.at(-1)!)),
    s.size * 1.2,
  );
  series.forEach((r, j) => {
    const pts = r.values.map((v, i) => [X(i), Y(v)] as const);
    const { fill: color, ...faint } = tone(j, own, s);
    const frame = { x: 0, y: 0, w, h, viewBox: [w, h] };
    if (!many && scale.lo === 0)
      layers.push({
        type: "path",
        name: `Area ${r.name}`,
        props: {
          ...frame,
          d: `${linePath(pts)}L${X(labels.length - 1)} ${Y(0)}L${X(0)} ${Y(0)}Z`,
          ...fill(s.color, 0.35),
        },
      });
    layers.push({
      type: "path",
      name: `Line ${r.name}`,
      props: {
        ...frame,
        d: linePath(pts),
        fills: [],
        ...faint,
        stroke: { color, width: j === own ? 8 : 5, align: "center" },
      },
    });
    const told = many ? new Set<number>() : tellingPoints(r.values, labels.indexOf(s.mark ?? ""));
    pts.forEach(([x, y], i) => {
      const said = written(r.values[i]!, unit);
      const named = many ? `${labels[i]}, ${r.name}` : labels[i]!;
      marks.push({ label: named, value: said, box: { x: x - 12, y: y - 12, w: 24, h: 24 } });
      if (!told.has(i)) return;
      const size = labels[i] === s.mark || (!s.mark && i === pts.length - 1) ? big : s.size;
      const room = wide(said, size, 700) + 8;
      layers.push({
        type: "ellipse",
        name: `Point ${named}`,
        props: { x: x - 12, y: y - 12, w: 24, h: 24, ...fill(color) },
      });
      layers.push(
        text(
          `Value ${named}`,
          said,
          {
            x: Math.min(plot.w - room, Math.max(0, x - room / 2)),
            y: y - size * 1.15 - 22,
            w: room,
            h: size * 1.15,
          },
          s,
          { size, weight: 700, align: "center" },
        ),
      );
    });
    if (many)
      layers.push(
        text(
          `Series ${r.name}`,
          r.name,
          { x: plot.w + 14, y: ends[j]! - s.size * 0.575, w: right, h: s.size * 1.15 },
          s,
          { weight: j === own ? 700 : 500 },
        ),
      );
  });
  // names that would run into each other are thinned out, never the last
  const every = Math.ceil((pad * 2 + 16) / ((plot.w - left) / (labels.length - 1)));
  labels.forEach((label, i) => {
    if ((labels.length - 1 - i) % every) return;
    const room = pad * 2 + 8;
    layers.push(
      text(
        `Name ${label}`,
        label,
        { x: X(i) - room / 2, y: plot.y + plot.h + 14, w: room, h: s.size * 1.15 },
        s,
        { align: "center" },
      ),
    );
  });
  return { layers, marks };
}

// the ends, the peak, the bottom and the one that is pointed at; all of them when they are few
function tellingPoints(values: number[], mark: number) {
  if (values.length <= 5) return new Set(values.keys());
  const peak = values.indexOf(Math.max(...values));
  return new Set([0, values.length - 1, mark < 0 ? peak : mark]);
}

// labels beside the ends of lines, pushed apart until none touch
function spread(ys: number[], gap: number) {
  const order = ys.map((_, i) => i).toSorted((a, b) => ys[a]! - ys[b]!);
  const out = [...ys];
  order.forEach((i, k) => {
    if (k) out[i] = Math.max(out[i]!, out[order[k - 1]!]! + gap);
  });
  return out;
}
