import {
  type Box,
  type Chart,
  type Layer,
  linePath,
  ticks,
  type Wide,
} from "@arture/ai-client/chart";
import type { Drawn } from "@arture/sheet";

export type Look = {
  ink: string;
  // what is drawn on
  ground: string;
  // one for each series, always in the same order
  colors: string[];
  font: string;
  size: number;
};
type Form = "columns" | "bars" | "line" | "area" | "scatter";
export type Plot = { form: Form; data: Drawn; w: number; h: number; look: Look; wide: Wide };
type Rect = { x: number; y: number; w: number; h: number };

// marks over a quiet scale, for more numbers than can be written beside their marks
export function plot({ form, data, w, h, look, wide, say }: Plot & { say: (v: number) => string }) {
  const { labels, series, xs } = data;
  const { size, ink } = look;
  const layers: Layer[] = [];
  const marks: Chart["marks"] = [];
  const small = size * 0.88;
  const words = (name: string, text: string, box: Rect, align: string) =>
    layers.push({
      type: "text",
      name,
      text,
      props: {
        ...box,
        font: look.font,
        size: small,
        weight: 400,
        color: ink,
        opacity: 0.7,
        lineHeight: 1.2,
        align,
      },
    });
  const fill = (color: string, opacity = 1) => ({ fill: color, ...(opacity < 1 && { opacity }) });
  const color = (j: number) => look.colors[j % look.colors.length]!;

  const top = series.length > 1 ? legend() : size * 0.6;
  const lying = form === "bars";
  const all = series.flatMap((s) => s.values.filter((v) => v !== null));
  const block = lying || form === "columns" || form === "area";
  const scale = ticks(
    block ? Math.min(0, ...all) : Math.min(...all),
    block ? Math.max(0, ...all) : Math.max(...all),
  );
  const said = scale.at.map(say);
  const edge = Math.max(...said.map((t) => wide(t, small, 400)));
  const names = Math.min(w * 0.35, Math.max(...labels.map((l) => wide(l, small, 400)), 0));
  const left = (lying ? names : edge) + size * 0.7;
  const right = lying ? edge / 2 : size * 0.4;
  const area = { x: left, y: top, w: w - left - right, h: h - top - small * 2 };
  const at = (v: number) => {
    const k = (v - scale.lo) / (scale.hi - scale.lo);
    return lying ? area.x + k * area.w : area.y + area.h - k * area.h;
  };

  for (const [i, v] of scale.at.entries()) {
    const line = v === 0 || (i === 0 && scale.lo > 0) ? 0.5 : 0.13;
    const box = lying
      ? { x: at(v) - 1, y: area.y, w: 2, h: area.h }
      : { x: area.x, y: at(v) - 1, w: area.w, h: 2 };
    layers.push({ type: "rect", name: `Scale ${said[i]}`, props: { ...box, ...fill(ink, line) } });
    if (lying)
      words(
        `Scale ${said[i]}`,
        said[i]!,
        { x: at(v) - edge, y: area.y + area.h + small * 0.6, w: edge * 2, h: small * 1.2 },
        "center",
      );
    else
      words(
        `Scale ${said[i]}`,
        said[i]!,
        { x: 0, y: at(v) - small * 0.6, w: edge, h: small * 1.2 },
        "right",
      );
  }

  if (form === "scatter") scatter();
  else if (block && form !== "area") bars();
  else lines();
  return { layers, marks };

  // what each colour stands for, in as many rows as they need
  function legend(): number {
    let [x, y] = [0, 0];
    for (const [j, { name }] of series.entries()) {
      const long = wide(name, small, 400) + 4;
      if (x && x + size + long > w) [x, y] = [0, y + small * 1.6];
      const square = { x, y: y + small * 0.25, w: small * 0.7, h: small * 0.7, radius: 4 };
      layers.push({ type: "rect", name: `Key ${name}`, props: { ...square, ...fill(color(j)) } });
      words(`Series ${name}`, name, { x: x + small, y, w: long, h: small * 1.2 }, "left");
      x += small + long + size;
    }
    return y + small * 2.2;
  }

  function named(i: number, middle: number, band: number, every: number) {
    if (i % every) return;
    const text = labels[i]!;
    if (lying)
      return words(
        `Name ${text}`,
        text,
        { x: 0, y: middle - small * 0.6, w: names, h: small * 1.2 },
        "right",
      );
    const room = Math.max(band * every, wide(text, small, 400) + 4);
    words(
      `Name ${text}`,
      text,
      { x: middle - room / 2, y: area.y + area.h + small * 0.6, w: room, h: small * 1.2 },
      "center",
    );
  }
  // names that would run into each other are thinned out
  function thinned(band: number): number {
    const need = lying
      ? small * 1.3
      : Math.max(...labels.map((l) => wide(l, small, 400))) + size * 0.5;
    return Math.max(1, Math.ceil(need / band));
  }

  function bars() {
    const band = (lying ? area.h : area.w) / labels.length;
    const every = thinned(band);
    const thick = Math.min((band * 0.76) / series.length, size * 3.4);
    const gap = series.length > 1 && thick > 12 ? 4 : 0;
    const zero = at(0);
    for (const [i, label] of labels.entries()) {
      const middle = (lying ? area.y : area.x) + (i + 0.5) * band;
      named(i, middle, band, every);
      for (const [j, s] of series.entries()) {
        const v = s.values[i];
        if (v === null || v === undefined) continue;
        const from = middle - (thick * series.length) / 2 + j * thick + gap / 2;
        const [a, b] = [Math.min(zero, at(v)), Math.max(zero, at(v))];
        const box = lying
          ? { x: a, y: from, w: b - a, h: thick - gap }
          : { x: from, y: a, w: thick - gap, h: b - a };
        const name = series.length > 1 ? `${label}, ${s.name}` : label;
        layers.push({
          type: "rect",
          name: `Bar ${name}`,
          props: { ...box, radius: ends(v, box), ...fill(color(j)) },
        });
        marks.push({ label: name, value: say(v), box });
      }
    }
  }
  // rounded only where a bar ends
  function ends(v: number, b: Box) {
    const r = Math.min(6, b.w / 3, b.h / 3);
    if (lying) return v < 0 ? [r, 0, 0, r] : [0, r, r, 0];
    return v < 0 ? [0, 0, r, r] : [r, r, 0, 0];
  }

  function lines() {
    const step = area.w / Math.max(1, labels.length - 1);
    const xAt = (i: number) => (labels.length > 1 ? area.x + i * step : area.x + area.w / 2);
    const every = thinned(step);
    for (const i of labels.keys()) named(i, xAt(i), step, every);
    const frame = { x: 0, y: 0, w, h, viewBox: [w, h] };
    for (const [j, s] of series.entries()) {
      // a missing number leaves a gap
      const runs: [number, number][][] = [[]];
      for (const [i, v] of s.values.entries()) {
        if (v === null) {
          runs.push([]);
          continue;
        }
        runs.at(-1)!.push([xAt(i), at(v)]);
        const box = { x: xAt(i) - 8, y: at(v) - 8, w: 16, h: 16 };
        marks.push({
          label: series.length > 1 ? `${labels[i]}, ${s.name}` : labels[i]!,
          value: say(v),
          box,
        });
        const alone = s.values[i - 1] == null && s.values[i + 1] == null;
        if (alone)
          layers.push({
            type: "ellipse",
            name: `Point ${labels[i]}`,
            props: { ...box, ...fill(color(j)) },
          });
      }
      const full = runs.filter((r) => r.length > 1);
      if (!full.length) continue;
      if (form === "area") {
        const d = full
          .map((r) => `${linePath(r)}L${r.at(-1)![0]} ${at(0)}L${r[0]![0]} ${at(0)}Z`)
          .join("");
        layers.push({
          type: "path",
          name: `Area ${s.name}`,
          props: { ...frame, d, ...fill(color(j), 0.18) },
        });
      }
      const stroke = { color: color(j), width: 5, align: "center" };
      layers.push({
        type: "path",
        name: `Line ${s.name}`,
        props: { ...frame, d: full.map(linePath).join(""), fills: [], stroke },
      });
    }
  }

  function scatter() {
    const over = xs ?? labels.map((_, i) => i + 1);
    const across = ticks(Math.min(...over), Math.max(...over));
    const xAt = (v: number) => area.x + ((v - across.lo) / (across.hi - across.lo)) * area.w;
    for (const v of across.at) {
      const text = new Intl.NumberFormat("en", { maximumFractionDigits: 6 }).format(v);
      const room = wide(text, small, 400) + 8;
      const x = Math.min(w - room, xAt(v) - room / 2);
      words(
        `Across ${text}`,
        text,
        { x, y: area.y + area.h + small * 0.6, w: room, h: small * 1.2 },
        "center",
      );
    }
    const r = over.length > 150 ? 7 : 10;
    for (const [j, s] of series.entries())
      s.values.forEach((v, i) => {
        if (v === null) return;
        const box = { x: xAt(over[i]!) - r, y: at(v) - r, w: r * 2, h: r * 2 };
        const name = `${over[i]}${series.length > 1 ? `, ${s.name}` : ""}`;
        layers.push({
          type: "ellipse",
          name: `Point ${name}`,
          props: { ...box, ...fill(color(j), 0.8) },
        });
        marks.push({ label: name, value: say(v), box });
      });
  }
}
