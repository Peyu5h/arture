import type { Ref } from "../cv";
import { bareWeb, type Entry, period, type Section, shown, webOf } from "../model";
import { HAIR, INK, type Kit, SOFT } from "./kit";
import { baseline, beside, type Piece, para, type Row, type Run, widthOf } from "./text";

const DOT = "•";
const R = 2.6;
const EMPTY: Row = { h: 0, gap: 0, keep: true, draw: () => [] };
type Box = { x: number; w: number };

// the title of a part, over it or in the margin beside it
function title(k: Kit, s: Section, { x, w }: Box): Row[] {
  const { d, size, color } = k;
  const ref = { section: s.id };
  const line = (run: Run, lead = 1.3, gap = 21) =>
    para(k.m, { runs: [run], x, w, lead, ref, gap: k.air(gap), keep: true });
  if (d.title === "caps") {
    const text = s.title.toUpperCase();
    return line(k.text(text, { font: d.strong, size: size * 0.84, track: 0.5, color }), 1.9, 20);
  }
  if (d.title === "big") {
    const run = k.text(s.title, { font: d.head, size: size * 1.5, track: -0.2, color });
    return line(run, 1.6, 20);
  }
  if (d.title === "tab") {
    const run = k.text(s.title, { font: d.head, size: size * 1.22, color });
    const bar = (y: number, h: number): Piece[] => [
      { t: "box", x: x - 12, y: y + h * 0.2, w: 4, h: h * 0.6, color },
    ];
    return line(run, 1.7, 20).map((row) => beside(row, bar));
  }
  if (d.title === "across") {
    const text = s.title.toUpperCase();
    const run = k.text(text, { font: d.head, size: size * 0.95, track: 0.9, color });
    const under = (y: number, h: number): Piece[] => [
      { t: "box", x, y: y + h - 0.5, w, h: 0.6, color },
    ];
    return [
      ...line(run, 1.55, 18).map((row) => beside(row, under, false)),
      { ...EMPTY, h: k.air(6) },
    ];
  }
  const run = k.text(s.title, { font: d.head, size: size * 1.18, color });
  const under = (y: number, h: number): Piece[] => [
    { t: "box", x, y: y + h, w, h: 0.5, color: HAIR },
  ];
  return [...line(run, 1.55).map((row) => beside(row, under, false)), { ...EMPTY, h: k.air(7) }];
}

const quiet = (k: Kit, text: string): Run =>
  k.text(text, {
    font: k.d.quiet,
    color: SOFT,
    ...(k.d.quiet.startsWith("plex") && { size: k.size * 0.9 }),
  });

// one line with something at its right edge, which the left part leaves room for
function split(k: Kit, left: Run[], right: Run | null, box: Box, more: Partial<Row>, ref: Ref) {
  const room = right ? widthOf(k.m, right) + 12 : 0;
  const rows = para(k.m, { runs: left, ...box, w: box.w - room, lead: k.lead, ref, keep: true });
  const [first, ...rest] = rows;
  if (!first) return [];
  const all = [{ ...first, ...more }, ...rest];
  const last = all.pop()!;
  if (!right) return [...all, last];
  // on the first line, but read after what it belongs to
  const up = all.length * first.h;
  const w = widthOf(k.m, right);
  const end = (y: number, h: number): Piece[] => [
    { ...right, t: "text", x: box.x + box.w - w, y: baseline(y - up, h, k.size), w, ref },
  ];
  return [...all, beside(last, end, false)];
}

function entry(k: Kit, s: Section, e: Entry, box: Box, first: boolean): Row[] {
  const { d, color } = k;
  const ref = { section: s.id, item: e.id };
  const when = period(e);
  const strong = (text: string, more?: Partial<Run>) => k.text(text, { font: d.strong, ...more });
  const gap = first ? 0 : k.air(s.kind === "certificates" || s.kind === "awards" ? 5 : 12);
  const link = webOf(e.link);
  const side = when && d.when === "right" ? quiet(k, when) : null;
  const named = [e.title, e.place].filter(Boolean);
  const rows: Row[] = [];
  const top = { gap };
  const linked = link && { link, color };

  if (d.first === "place") {
    const [head, sub] = e.place ? [e.place, e.title] : [e.title, ""];
    const where = e.where ? [k.text(`, ${e.where}`, { color: SOFT })] : [];
    rows.push(...split(k, [strong(head, linked || {}), ...where], side, box, top, ref));
    if (sub)
      rows.push(
        ...split(
          k,
          [k.text(sub, { color: d.quiet.startsWith("plex") ? INK : color })],
          null,
          box,
          {},
          ref,
        ),
      );
  } else {
    const place = [e.title ? e.place : "", e.where].filter(Boolean).join(", ");
    const head = strong(named[0] ?? "", linked || {});
    // side by side when dates stand at the edge, one under the other when there is less room
    const inline = d.when !== "under" && place;
    rows.push(
      ...split(
        k,
        [head, ...(inline ? [k.text(`, ${place}`, { color: SOFT })] : [])],
        side,
        box,
        top,
        ref,
      ),
    );
    const under = [inline ? "" : place, d.when === "under" ? when : ""]
      .filter(Boolean)
      .join("  ·  ");
    if (under) rows.push(...split(k, [quiet(k, under)], null, box, {}, ref));
  }
  if (link && !named.length)
    rows.push(
      ...para(k.m, { runs: [k.text(bareWeb(link), { link, color })], ...box, lead: k.lead, ref }),
    );
  const text = e.text.trim();
  if (text)
    rows.push(...para(k.m, { runs: [k.text(text)], ...box, lead: k.lead, ref, gap: k.air(1) }));
  const points = e.points.filter((p) => p.trim());
  const indent = k.size * 1.15;
  for (const [i, point] of points.entries()) {
    const lines = para(k.m, {
      runs: [k.text(point.trim())],
      x: box.x + indent,
      w: box.w - indent,
      lead: k.lead,
      ref,
      gap: k.air(i ? 2.5 : 3),
    });
    const dot = (y: number, h: number): Piece[] => [
      { ...k.text(DOT, { color }), t: "text", x: box.x + 1, y: baseline(y, h, k.size), w: 4, ref },
    ];
    rows.push(...lines.map((row, n) => (n ? row : beside(row, dot))));
  }
  if (points.length || text) return rows;
  const last = rows.at(-1);
  if (last) rows[rows.length - 1] = { ...last, keep: false };
  return rows;
}

// room for the longest dates, the same in every part
function gutterOf(k: Kit): number {
  const all = shown(k.r).flatMap((s) => s.entries.map((e) => widthOf(k.m, quiet(k, period(e)))));
  return Math.min(150, Math.max(k.d.gutter ?? 0, Math.max(0, ...all) + padOf(k)));
}
const padOf = (k: Kit) => (k.d.rail ? 26 : 16);

// lines beside the first of others, which make room where they are fewer
function onFirst(k: Kit, rows: Row[], first: Row[]): Row[] {
  const line = k.size * k.lead;
  const more = Array.from({ length: Math.max(0, first.length - rows.length) }, () => ({
    ...EMPTY,
    h: line,
  }));
  return [...rows, ...more].map((row, i) =>
    i ? row : beside(row, (y) => first.flatMap((f, n) => f.draw(y + n * line))),
  );
}

// a line along all of them, with a dot where each begins
function rail(k: Kit, rows: Row[], x: number, last: boolean): Row[] {
  return rows.map((row, i) =>
    beside(row, (y) => {
      const mid = y + (k.size * k.lead) / 2;
      const end = i === rows.length - 1;
      const from = i ? y - row.gap : mid;
      const to = last && end ? y + row.h * 0.6 : y + row.h + k.air(end ? 12 : 0);
      const line: Piece = {
        t: "box",
        x: x - 0.4,
        y: from,
        w: 0.8,
        h: Math.max(0, to - from),
        color: HAIR,
      };
      const dot: Piece = {
        t: "box",
        x: x - R,
        y: mid - R,
        w: 2 * R,
        h: 2 * R,
        color: k.color,
        round: R,
      };
      return i ? [line] : [line, dot];
    }),
  );
}

function groups(k: Kit, s: Section, box: Box): Row[] {
  return s.groups.flatMap((g, i) => {
    const label = g.label ? [k.text(`${g.label}: `, { font: k.d.strong })] : [];
    return para(k.m, {
      runs: [...label, k.text(g.items.trim())],
      ...box,
      lead: k.lead,
      ref: { section: s.id, item: g.id },
      gap: i ? k.air(3.5) : 0,
    });
  });
}

// a part of the resume as lines
export function part(k: Kit, s: Section, box: Box): Row[] {
  const { d } = k;
  const ref = { section: s.id };
  const text = (at: Box) =>
    s.shape === "text"
      ? para(k.m, { runs: [k.text(s.text.trim())], ...at, lead: k.lead, ref })
      : groups(k, s, at);
  const list = (at: Box) => s.entries.flatMap((e, i) => entry(k, s, e, at, !i));
  if (d.title === "side") {
    const room = d.gutter!;
    const at = { x: box.x + room, w: box.w - room };
    const name = k.text(s.title, { color: SOFT });
    const named = para(k.m, { runs: [name], x: box.x, w: room - 16, lead: k.lead, ref });
    const draw = (y: number): Piece[] => [{ t: "box", x: box.x, y, w: box.w, h: 0.5, color: HAIR }];
    return [
      { ...EMPTY, h: k.air(13), gap: k.air(15), draw },
      ...onFirst(k, s.shape === "entries" ? list(at) : text(at), named),
    ];
  }
  const head = title(k, s, box);
  if (s.shape !== "entries") return [...head, ...text(box)];
  if (d.when !== "gutter") return [...head, ...list(box)];
  const room = gutterOf(k);
  const at = { x: box.x + room, w: box.w - room };
  const dated = s.entries.flatMap((e, i) => {
    const date = { runs: [quiet(k, period(e))], x: box.x, w: room - padOf(k), lead: k.lead };
    const dates = period(e) ? para(k.m, { ...date, ref: { ...ref, item: e.id } }) : [];
    const rows = onFirst(k, entry(k, s, e, at, !i), dates);
    return d.rail ? rail(k, rows, at.x - 13, i === s.entries.length - 1) : rows;
  });
  return [...head, ...dated];
}
