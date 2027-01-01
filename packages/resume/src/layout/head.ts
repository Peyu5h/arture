import { PERSON_PART, reach } from "../model";
import { INK, type Kit, SOFT } from "./kit";
import { beside, type Para, type Piece, para, type Row, type Run, widthOf } from "./text";

const ref = { section: PERSON_PART };

// as many on a line as fit, with a dot between them but never at an end
function reached(k: Kit, color: string, soft: string, box: Omit<Para, "runs" | "lead">): Row[] {
  const dot = k.text("  ·  ", { color: soft });
  const lines: Run[][] = [];
  let room = 0;
  for (const c of reach(k.r.person)) {
    const run = k.text(c.text, { color, ...(c.link && { link: c.link }) });
    const w = widthOf(k.m, run);
    if (lines.length && w + widthOf(k.m, dot) <= room) {
      lines.at(-1)!.push(dot, run);
      room -= w + widthOf(k.m, dot);
    } else {
      lines.push([run]);
      room = box.w - w;
    }
  }
  return lines.flatMap((runs, i) =>
    para(k.m, { runs, lead: 1.5, keep: true, ref, ...box, gap: i ? 0 : (box.gap ?? 0) }),
  );
}

// the name and how to reach somebody: across the page, or only its first column
export function header(k: Kit, box: { x: number; w: number }): Row[] {
  const { d, r, color, size } = k;
  const { name, headline } = r.person;
  const grow = size / d.size;
  const big = d.named.size * grow;
  const on = d.header === "band" ? "#ffffff" : d.header === "bar" || d.side ? color : INK;
  const named = k.text(d.named.caps ? name.toUpperCase() : name, {
    font: d.top,
    size: big,
    color: on,
    ...(d.named.track && { track: d.named.track * grow }),
  });
  const align = d.header === "centre" ? { align: "centre" as const } : {};
  const soft = d.header === "band" ? "#e3e9f0" : SOFT;
  const sub = k.text(headline, { size: size * 1.18, color: d.header === "band" ? soft : INK });
  const ink = d.header === "band" ? "#ffffff" : INK;
  const keep = true;

  if (d.header === "split") {
    // the name on the left, the rest beside it
    const half = box.w * 0.46;
    const left = [
      ...(name ? para(k.m, { runs: [named], x: box.x, w: half, lead: 1.2, keep, ref }) : []),
      ...(headline ? para(k.m, { runs: [sub], x: box.x, w: half, lead: 1.4, keep, ref }) : []),
    ];
    const right = reached(k, ink, soft, { x: box.x + half, w: box.w - half, align: "right" });
    return side(left, right);
  }
  const rows = [
    ...(name
      ? para(k.m, {
          runs: [named],
          ...box,
          lead: d.named.size > 40 ? 1.12 : 1.22,
          ...align,
          keep,
          ref,
        })
      : []),
    ...(headline
      ? para(k.m, { runs: [sub], ...box, lead: 1.45, ...align, gap: k.air(2), keep, ref })
      : []),
    ...reached(k, ink, soft, { ...box, ...align, gap: k.air(5) }),
  ];
  if (d.header === "bar") {
    const bar: Row = {
      h: k.air(18),
      gap: 0,
      keep,
      draw: (y) => [{ t: "box", x: box.x, y, w: box.w, h: 5, color }],
    };
    return [bar, ...rows];
  }
  if (d.header !== "band") return rows;
  // behind everything, as high as what stands on it
  const pad = k.y * 0.72;
  const high = rows.reduce((n, row) => n + row.h + row.gap, 0) + 2 * pad;
  const ground = (): Piece[] => [{ t: "box", x: 0, y: 0, w: k.w, h: high, color }];
  const lift = pad - k.y;
  const raised = rows.map((row) => ({ ...row, draw: (y: number) => row.draw(y + lift) }));
  const [first, ...rest] = raised;
  if (!first) return [];
  const under: Row = { h: Math.max(0, pad + lift), gap: 0, keep, draw: () => [] };
  return [beside(first, ground), ...rest, under];
}

// two stacks of lines on the same rows
function side(left: Row[], right: Row[]): Row[] {
  const sum = (rows: Row[]) => rows.reduce((n, r) => n + r.h, 0);
  const all = (rows: Row[]) => (y: number) => {
    let at = y;
    return rows.flatMap((r) => {
      const out = r.draw(at);
      at += r.h;
      return out;
    });
  };
  return [
    {
      h: Math.max(sum(left), sum(right)),
      gap: 0,
      keep: true,
      draw: (y) => [...all(left)(y), ...all(right)(y)],
    },
  ];
}
