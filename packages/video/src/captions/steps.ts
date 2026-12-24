import { isFree } from "../model/place";
import { type CaptionClip, endOf } from "../model/schema";
import { fail, OK, type Step } from "../model/steps";
import type { Timeline } from "../model/timeline";
import { allWords, type Line, makeLines } from "./lines";
import { CAPTION_OPS, type CaptionOp } from "./ops";
import { CAPTIONS_ID, CaptionStyle, MOST_WORDS, usualStyle, Words } from "./style";
import { retime, shiftWords, shown, spread, textOf, wordsOf } from "./words";

const NAMES: ReadonlySet<string> = new Set(CAPTION_OPS.map((o) => o.shape.op.value));
export const isCaptionOp = (op: { op: string }): op is CaptionOp => NAMES.has(op.op);

export const captionsOf = (tl: Timeline) =>
  tl.store
    .tracks("caption")
    .flatMap((t) => tl.store.clips(t.id).filter((c) => c.type === "caption"));

interface Names {
  real: (id: string) => string;
  claim: (as?: string) => string;
}

export function captionStep(tl: Timeline, op: CaptionOp, { real, claim }: Names): Step {
  const all = captionsOf(tl);
  if (op.op === "add_captions") {
    const lines = timed(op.lines);
    if (!lines.ok) return lines;
    const taken = op.replace ? [] : all;
    const hit = lines.lines.find((l) => !isFree(taken, l.start, l.dur));
    if (hit)
      return fail(
        `frames ${hit.start} to ${endOf(hit)} already have a caption; replace all of them, or leave a gap`,
      );
    const r = restyle(tl, op.style ?? {});
    if (!r.ok) return r;
    if (op.replace) for (const c of all) tl.remove(c.id);
    write(tl, lines.lines, claim);
    return OK;
  }
  if (!all.length) return fail("there are no captions yet; use add_captions");
  switch (op.op) {
    case "caption_style":
      return restyle(tl, op.props);
    case "shift_captions": {
      const later = all.filter((c) => c.start >= op.from);
      const first = later[0];
      if (!first) return fail(`no caption starts at frame ${op.from} or after`);
      const before = all[all.length - later.length - 1];
      const room = first.start - (before ? endOf(before) : 0);
      if (room + op.by < 0)
        return fail(`these captions can move ${room} frames earlier at most, not ${-op.by}`);
      for (const c of later) tl.patch(c.id, { start: c.start + op.by });
      return OK;
    }
    case "remake_captions": {
      const words = allWords(all);
      for (const c of all) tl.remove(c.id);
      write(tl, makeLines(words, { chars: op.chars, fps: tl.store.project.fps }), claim);
      return OK;
    }
    case "replace_in_captions": {
      const find = new RegExp(
        op.find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        op.matchCase ? "gu" : "giu",
      );
      let changed = false;
      for (const c of all) {
        const text = textOf(shown(c));
        const next = text.replace(find, () => op.with);
        if (next === text) continue;
        changed = true;
        if (next.trim()) edit(tl, c, next);
        else tl.remove(c.id);
      }
      return changed ? OK : fail(`no caption says "${op.find}"`);
    }
  }

  const i = all.findIndex((c) => c.id === real(op.id));
  const clip = all[i];
  if (!clip) return fail(`caption ${op.id} does not exist`);
  switch (op.op) {
    case "edit_caption":
      if (!op.text.trim()) return fail("a caption needs a word; delete it instead");
      return edit(tl, clip, op.text);
    case "split_caption": {
      const words = shown(clip);
      const next = words[op.word];
      if (!next || clip.dur < 2)
        return fail(`${op.id} has ${words.length} words, so it cannot be split at ${op.word}`);
      const at = Math.max(1, Math.min(clip.dur - 1, Math.round(next.from)));
      tl.patch(clip.id, { dur: at, words: words.slice(0, op.word), fadeOut: 0 });
      tl.write({
        ...clip,
        id: claim(op.as),
        start: clip.start + at,
        dur: clip.dur - at,
        words: shiftWords(words.slice(op.word), -at),
        fadeIn: 0,
      });
      return OK;
    }
    case "join_caption": {
      const before = all[i - 1];
      if (!before) return fail(`${op.id} is the first caption`);
      const words = [...shown(before), ...shiftWords(shown(clip), clip.start - before.start)];
      const { fadeOut } = clip;
      const r = put(tl, before, words, { dur: endOf(clip) - before.start, fadeOut });
      if (r.ok) tl.remove(clip.id);
      return r;
    }
  }
}

function edit(tl: Timeline, c: CaptionClip, text: string) {
  const now = shown(c);
  const at = c.words.indexOf(now[0]!);
  // words a trim has hidden stay where they are
  const [head, tail] = now.length
    ? [c.words.slice(0, at), c.words.slice(at + now.length)]
    : [[], []];
  return put(tl, c, [...head, ...retime(now, text, c.dur), ...tail]);
}

// a list the schema would refuse must never reach the document, where it would be left out
function put(tl: Timeline, c: CaptionClip, words: unknown, props: Partial<CaptionClip> = {}): Step {
  const r = Words.safeParse(words);
  if (!r.success) return fail(`too many words for one caption (${MOST_WORDS} at most)`);
  tl.patch(c.id, { ...props, words: r.data });
  return OK;
}

function restyle(tl: Timeline, props: Record<string, unknown>): Step {
  const track = tl.store.tracks("caption")[0];
  const known = Object.keys(CaptionStyle.shape);
  const extra = Object.keys(props).filter((k) => !known.includes(k));
  if (extra.length)
    return fail(`captions have no ${extra.join(", ")}; they have ${known.join(", ")}`);
  const style = CaptionStyle.safeParse({
    ...(track?.style ?? usualStyle(tl.store.project)),
    ...props,
  });
  if (!style.success)
    return fail(style.error.issues.map((e) => `${e.path.join(".")} ${e.message}`).join("; "));
  if (track) tl.patch(track.id, { style: style.data });
  else
    tl.write({
      id: CAPTIONS_ID,
      type: "track",
      kind: "caption",
      index: tl.indexFor()!,
      muted: false,
      hidden: false,
      style: style.data,
    });
  return OK;
}

function write(tl: Timeline, lines: readonly Line[], claim: () => string) {
  const trackId = tl.store.tracks("caption")[0]!.id;
  for (const l of lines)
    tl.write({ ...l, id: claim(), type: "caption", trackId, fadeIn: 0, fadeOut: 0, speed: 1 });
}

type Asked = Extract<CaptionOp, { op: "add_captions" }>["lines"];
function timed(asked: Asked) {
  const lines: Line[] = [];
  for (const l of [...asked].sort((a, b) => a.start - b.start)) {
    const dur = l.dur ?? (l.words && Math.max(1, Math.ceil(Math.max(...l.words.map((w) => w.to)))));
    if (!dur) return fail(`the line at ${l.start} needs a dur, or words with times`);
    const texts = l.words ? [] : wordsOf(l.text ?? "");
    const words = Words.safeParse(l.words ?? spread(texts, [[0, dur]]));
    if (!words.success) return fail(`the line at ${l.start} needs 1 to ${MOST_WORDS} words`);
    const last = lines.at(-1);
    if (last?.start === l.start)
      return fail(`two lines start at ${l.start}; put their words in one`);
    // two people talking at once: the line that began first makes way
    if (last) last.dur = Math.min(last.dur, l.start - last.start);
    lines.push({ start: l.start, dur, words: words.data });
  }
  return { ok: true as const, lines };
}
