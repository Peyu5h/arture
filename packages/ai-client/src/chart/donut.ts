import { type Chart, fill, type Input, type Layer, SHADE, text, written } from "./parts";
import { arcPath } from "./scale";

// parts of a whole, the largest first, each named beside the ring with its value
export function donut({ data, w, h, style: s, wide }: Input): Chart {
  const { labels, series, unit } = data;
  const values = series[0]!.values;
  const total = values.reduce((a, b) => a + b, 0);
  const big = Math.round(s.size * 1.7);
  const words = values.map((v) => written(v, unit));
  const column =
    Math.max(...words.map((x) => wide(x, big, 700)), ...labels.map((l) => wide(l, s.size, 500))) +
    big * 0.9;
  const d = Math.min(h, w - column - s.size * 2);
  const layers: Layer[] = [];
  const marks: Chart["marks"] = [];
  const hot =
    s.mark && labels.includes(s.mark)
      ? labels.indexOf(s.mark)
      : values.indexOf(Math.max(...values));
  const row = Math.min(h / labels.length, big * 2.7);
  const top = (h - row * labels.length) / 2;
  let from = 0;
  let quiet = 0;
  values.forEach((v, i) => {
    const to = from + v / total;
    const paint = i === hot ? fill(s.accent) : fill(s.color, SHADE[quiet++] ?? 0.16);
    const said = words[i]!;
    layers.push({
      type: "path",
      name: `Part ${labels[i]}`,
      props: {
        x: 0,
        y: (h - d) / 2,
        w: d,
        h: d,
        viewBox: [1000, 1000],
        d: arcPath(from, to, 500, i === hot ? 270 : 300),
        ...paint,
      },
    });
    const x = d + s.size * 2;
    const y = top + row * i;
    layers.push(
      {
        type: "rect",
        name: `Key ${labels[i]}`,
        props: { x, y: y + big * 0.3, w: big * 0.55, h: big * 0.55, ...paint },
      },
      text(`Value ${labels[i]}`, said, { x: x + big * 0.9, y, w: column, h: big * 1.15 }, s, {
        size: big,
        weight: 700,
      }),
      text(
        `Name ${labels[i]}`,
        labels[i]!,
        { x: x + big * 0.9, y: y + big * 1.15, w: column, h: s.size * 1.15 },
        s,
      ),
    );
    marks.push({ label: labels[i]!, value: said, box: { x: 0, y: (h - d) / 2, w: d, h: d } });
    from = to;
  });
  return { layers, marks };
}
