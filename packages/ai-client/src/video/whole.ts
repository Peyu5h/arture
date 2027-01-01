import {
  type CaptionClip,
  type Clip,
  endOf,
  framesFrom,
  isVisual,
  type Keys,
  type TimelineOpInput as Op,
  type Project,
  sourceFrames,
  type Timeline,
  usualStyle,
  type VisualClip,
} from "@arture/video";
import type { Host } from "./host";
import { writeOnBeat } from "./on-beat";
import { writeDressed, writeHeard, writeTitled } from "./ready";
import type { WholeOp } from "./schema";

// changes to the whole edit, written out as ordinary ops
export function writeOut(
  tl: Timeline,
  op: Exclude<WholeOp, { op: "template" }>,
  host: Host,
): Op[] | string {
  if (op.op === "title") return writeTitled(tl, op);
  if (op.op === "sound") return writeHeard(tl, op);
  if (op.op === "dress") return writeDressed(tl, op);
  if (op.op === "resize") return resize(tl, op, host);
  if (op.op === "pace") return pace(tl, op.by);
  if (op.op === "on_beat") return writeOnBeat(tl, op.every, host);
  const { fps } = tl.store.project;
  const ranges = op.ranges.map(([a, b]) => [Math.round(a * fps), Math.round(b * fps)] as const);
  return cut(tl, ranges, new Set(op.sound));
}

type Span = readonly [number, number];
// a word between two cuts is longer than this
const BLIP = 0.1;
function tidy(ranges: readonly Span[], fps: number) {
  const out: [number, number][] = [];
  for (const [a, b] of ranges.toSorted((x, y) => x[0] - y[0])) {
    const last = out.at(-1);
    if (b <= a) continue;
    if (last && a - last[1] < BLIP * fps) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  }
  return out;
}

// footage loses what is in the ranges. words, pictures and music only move, and end with the
// picture they ended with before
function cut(tl: Timeline, asked: readonly Span[], sound: ReadonlySet<string>) {
  const ranges = tidy(asked, tl.store.project.fps);
  const now = (t: number) =>
    ranges.reduce((left, [a, b]) => left - Math.max(0, Math.min(t, b) - a), t);
  const ops: Op[] = [];
  let n = 0;
  for (const track of tl.store.tracks()) {
    for (const c of tl.store.clips(track.id)) {
      if (c.type === "caption") {
        ops.push(...respoken(c, now, ranges));
        continue;
      }
      const taken = "in" in c && (c.type !== "audio" || sound.has(track.id));
      if (!taken) {
        ops.push(...follow(c, now(c.start), now(endOf(c))));
        continue;
      }
      let [id, start]: [string, number] = [c.id, c.start];
      const split = (at: number) => {
        const as = `tmp_part${++n}`;
        ops.push({ op: "split", id, at, as });
        return as;
      };
      for (const [a, b] of ranges.filter((r) => r[0] < endOf(c) && r[1] > c.start)) {
        if (a > start) {
          const rest = split(a);
          ops.push({ op: "move", id, start: now(start) });
          id = rest;
        }
        const rest = b < endOf(c) ? split(b) : "";
        ops.push({ op: "delete", id });
        [id, start] = [rest, b];
        if (!rest) break;
      }
      if (id) ops.push({ op: "move", id, start: now(start) });
    }
  }
  return ops;
}

// a caption stays one line: its words go where the sound of them went
function respoken(c: CaptionClip, now: (t: number) => number, ranges: readonly Span[]): Op[] {
  const start = now(c.start);
  const words = c.words.flatMap((w) => {
    const middle = c.start + (w.from + w.to) / 2;
    if (ranges.some(([a, b]) => middle >= a && middle < b)) return [];
    return [{ ...w, from: now(c.start + w.from) - start, to: now(c.start + w.to) - start }];
  });
  const [move, ...rest] = follow(c, words.length ? start : 0, words.length ? now(endOf(c)) : 0);
  if (!move || move.op === "delete" || JSON.stringify(words) === JSON.stringify(c.words))
    return move ? [move, ...rest] : [];
  return [{ op: "update", id: c.id, props: { words } }, move, ...rest];
}

// one clip in its new place, longer or shorter at its end
function follow(c: Clip, start: number, end: number): Op[] {
  if (end <= start) return [{ op: "delete", id: c.id }];
  const move: Op = { op: "move", id: c.id, start };
  if (end - start === c.dur) return start === c.start ? [] : [move];
  // room is made before it is needed
  const at = end - start < c.dur ? c.start : start;
  const trim: Op = { op: "trim", id: c.id, edge: "end", to: at + end - start };
  return at === start ? [move, trim] : [trim, move];
}

function pace(tl: Timeline, by: number) {
  const { store } = tl;
  const now = (t: number) => Math.round(t / by);
  const ops: Op[] = [];
  for (const track of store.tracks()) {
    let [end, before] = [0, -1];
    const own = store.clips(track.id).map((c): Op[] => {
      // clips that touched go on touching, whatever the rounding
      const start = before === c.start ? end : Math.max(end, now(c.start));
      before = endOf(c);
      if (!("speed" in c)) {
        end = Math.max(start + 1, now(endOf(c)));
        return follow(c, start, end);
      }
      const speed = c.speed * by;
      const asset = "asset" in c ? store.asset(c.asset) : undefined;
      const most =
        asset && "in" in c
          ? framesFrom(sourceFrames(asset, store.project.fps), { in: c.in, speed })
          : Number.POSITIVE_INFINITY;
      end = start + Math.max(1, Math.min(Math.round(c.dur / by), most));
      const move: Op = { op: "move", id: c.id, start };
      const faster: Op = { op: "speed", id: c.id, speed };
      return by > 1 ? [faster, move] : [move, faster];
    });
    ops.push(...(by > 1 ? own : own.reverse()).flat());
  }
  return ops;
}

// how large a picture has to be to leave no bars, when 1 shows all of it
export function fillOf(source: { w: number; h: number }, { w, h }: { w: number; h: number }) {
  const wide = source.w / source.h / (w / h);
  return Math.round(Math.max(wide, 1 / wide) * 1000) / 1000;
}

function resize(tl: Timeline, { w, h }: { w: number; h: number }, host: Host) {
  const { store } = tl;
  const { project } = store;
  const ops: Op[] = [{ op: "project", props: { w, h } }];
  for (const c of store.allClips())
    if (isVisual(c)) ops.push({ op: "update", id: c.id, props: refit(c, project, { w, h }, host) });
  const said = store.tracks("caption").find((t) => t.style)?.style;
  if (said) {
    // captions keep how they differ from the usual ones, which every shape has its own of
    const [was, usual] = [usualStyle(project), usualStyle({ w, h })];
    const size = Math.round((said.size / was.size) * usual.size);
    ops.push({ op: "caption_style", props: { size, y: said.y === was.y ? usual.y : said.y } });
  }
  return ops;

  function refit(c: VisualClip, was: Project, to: { w: number; h: number }, { size }: Host) {
    const [kx, ky] = [to.w / was.w, to.h / was.h];
    if (c.type === "text") {
      // letters stay as large as they were against the short side, as far as words and lines fit
      const k = Math.min(to.w, to.h) / Math.min(was.w, was.h);
      const wrap = Math.round(Math.min(c.w * k, to.w * 0.86));
      let letters = c.size * k;
      let box = size({ ...c, w: wrap, size: letters });
      while (letters > 12 && (box.w * c.scale > to.w * 0.9 || box.h * c.scale > to.h * 0.3)) {
        letters *= 0.92;
        box = size({ ...c, w: wrap, size: letters });
      }
      return place(c, kx, ky, 1, { w: wrap, size: Math.round(letters) });
    }
    if (c.type === "shape") {
      const all = c.w >= was.w && c.h >= was.h;
      const k = Math.min(to.w, to.h) / Math.min(was.w, was.h);
      return place(c, kx, ky, 1, all ? to : { w: c.w * k, h: c.h * k });
    }
    const asset = store.asset(c.asset);
    if (!asset?.w || !asset.h) return place(c, kx, ky, 1);
    const [before, after] = [fillOf(asset, was), fillOf(asset, to)];
    const scales = (c.keys as Keys | undefined)?.scale?.map((k) => k.value) ?? [c.scale];
    const least = Math.min(...scales);
    // a small picture in a corner stays small; one that was the scene fills the new shape
    if (least < 0.95) return place(c, kx, ky, 1);
    return place(c, kx, ky, after / (least >= before * 0.98 ? before : 1));
  }
}

// what follows keys is changed in its keys
function place(
  c: VisualClip,
  kx: number,
  ky: number,
  k: number,
  more: Record<string, unknown> = {},
) {
  const by = { x: kx, y: ky, scale: k };
  const keys = c.keys as Keys | undefined;
  const moved = Object.entries(keys ?? {}).map(([p, list]) => {
    const f = by[p as keyof typeof by] ?? 1;
    return [p, list.map((key) => ({ ...key, value: key.value * f }))];
  });
  const plain = (Object.keys(by) as (keyof typeof by)[])
    .filter((p) => !keys?.[p])
    .map((p) => [p, Math.round(c[p] * by[p] * 1000) / 1000]);
  return {
    ...more,
    ...Object.fromEntries(plain),
    ...(keys && { keys: Object.fromEntries(moved) }),
  };
}
