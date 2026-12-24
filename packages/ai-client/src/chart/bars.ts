import { type Chart, fill, type Input, type Layer, text, tone, written } from "./parts";

// upright or lying bars; every value is written at the end of its bar, so there is no axis
export function bars({ data, w, h, style: s, wide }: Input, lying: boolean): Chart {
  const { labels, series, unit } = data;
  const layers: Layer[] = [];
  const marks: Chart["marks"] = [];
  const all = series.flatMap((r) => r.values);
  const [lo, hi] = [Math.min(0, ...all), Math.max(0, ...all)];
  const words = all.map((v) => written(v, unit));
  const big = Math.round(s.size * 1.5);
  const sizeOf = (label: string) => (series.length === 1 && label === s.mark ? big : s.size);
  const key = series.length > 1 ? s.size * 2 : 0;
  // of several series the newest is what the slide is about, unless one is named
  const asked = series.findIndex((r) => r.name === s.mark);
  const own = asked < 0 ? series.length - 1 : asked;
  // room for the names on one side and for the values past the ends
  const names = lying
    ? Math.min(w * 0.4, Math.max(...labels.map((l) => wide(l, s.size, 500))) + 28)
    : 14 +
      s.size *
        1.15 *
        Math.min(
          3,
          Math.max(
            ...labels.map((l) =>
              Math.ceil((wide(l, s.size, 500) * 1.15) / (w / labels.length - 8)),
            ),
          ),
        );
  const ends = lying ? Math.max(...words.map((x) => wide(x, big, 700))) + 24 : big * 1.35;
  const below = lo < 0 ? ends : 0;
  const run = lying ? w - names - ends - below : h - key - names - ends - below;
  const across = lying ? h - key : w;
  const band = across / labels.length;
  const thick = (band * (lying ? 0.64 : 0.8)) / series.length;
  const k = run / (hi - lo);
  // where zero is, along the way the bars run
  const zero = lying ? names + below - lo * k : key + ends + hi * k;
  labels.forEach((label, i) => {
    const from = i * band + (lying ? key : 0);
    series.forEach((r, j) => {
      const v = r.values[i]!;
      const long = Math.abs(v) * k;
      const at = from + (band - thick * series.length) / 2 + j * thick;
      const deep = thick - (series.length > 1 ? 4 : 0);
      const box = lying
        ? { x: v < 0 ? zero - long : zero, y: at, w: long, h: deep }
        : { x: at, y: v < 0 ? zero : zero - long, w: deep, h: long };
      const paint =
        series.length > 1 ? tone(j, own, s) : fill(label === s.mark ? s.accent : s.color);
      const named = series.length > 1 ? `${label}, ${r.name}` : label;
      layers.push({
        type: "rect",
        name: `Bar ${named}`,
        props: {
          ...box,
          ...paint,
        },
      });
      const said = written(v, unit);
      marks.push({ label: named, value: said, box });
      const size = sizeOf(label);
      const room = Math.max(band / (lying ? 1 : series.length), wide(said, size, 700) + 8);
      layers.push(
        lying
          ? text(
              `Value ${named}`,
              said,
              {
                x: v < 0 ? box.x - ends : box.x + long + 14,
                y: box.y + deep / 2 - size * 0.575,
                w: ends,
                h: size * 1.15,
              },
              s,
              { size, weight: 700, align: v < 0 ? "right" : "left" },
            )
          : text(
              `Value ${named}`,
              said,
              {
                x: box.x + deep / 2 - room / 2,
                y: v < 0 ? box.y + long + 8 : box.y - size * 1.15 - 8,
                w: room,
                h: size * 1.15,
              },
              s,
              { size, weight: 700, align: "center" },
            ),
      );
    });
    layers.push(
      lying
        ? text(
            `Name ${label}`,
            label,
            { x: 0, y: from + band / 2 - s.size * 0.575, w: names - 28, h: s.size * 1.15 },
            s,
          )
        : text(
            `Name ${label}`,
            label,
            { x: from + 4, y: h - names + 14, w: band - 8, h: names - 14 },
            s,
            { align: "center" },
          ),
    );
  });
  // the ground they stand on
  const base = lying ? { x: zero - 3, y: key, w: 3, h: h - key } : { x: 0, y: zero, w, h: 3 };
  layers.push({ type: "rect", name: "Baseline", props: { ...base, ...fill(s.ink) } });
  if (key) {
    let at = 0;
    for (const [j, { name }] of series.entries()) {
      const long = wide(name, s.size, 500) + 6;
      const square = { x: at, y: s.size * 0.2, w: s.size * 0.8, h: s.size * 0.8 };
      layers.push(
        { type: "rect", name: `Key ${name}`, props: { ...square, ...tone(j, own, s) } },
        text(`Series ${name}`, name, { x: at + s.size * 1.2, y: 0, w: long, h: s.size * 1.15 }, s),
      );
      at += long + s.size * 2.7;
    }
  }
  return { layers, marks };
}
