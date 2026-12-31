import { SHEET } from "@arture/ai-client/video";
import { type Clip, captionsOf, isFootage, isVisual, type Timeline } from "@arture/video";
import { z } from "zod";

const FEWEST = 6;

// when a clip shows what it is: words with their entrance over
const calm = (c: Clip) => {
  const come = c.type === "text" && c.enter ? c.enter.dur : 0;
  const go = c.type === "text" && c.exit ? c.exit.dur : 0;
  return c.start + Math.round((come + c.dur - go) / 2);
};
// what an edit of a few clips is judged by: one alone at both ends too, as the shot moves under it
function momentsOf(clips: readonly Clip[]) {
  const at = clips.flatMap((c) => {
    const mid = calm(c);
    const off = clips.length < 3 ? Math.round((mid - c.start) * 0.6) : 0;
    return off ? [mid - off, mid, mid + off] : [mid];
  });
  return [...new Set(at)].sort((a, b) => a - b).slice(0, SHEET);
}

// a moment of every picture and every text with its words all there, else evenly spread
export function moments(tl: Timeline) {
  const { end, project } = tl.store;
  const shown = [...tl.store.allClips()].filter(isVisual);
  const near = project.fps / 4;
  const own = [...new Set(shown.map(calm))]
    .sort((a, b) => a - b)
    .filter((f, i, all) => !i || f - all[i - 1]! >= near);
  if (own.length > SHEET)
    return Array.from({ length: SHEET }, (_, i) => own[Math.floor((i * own.length) / SHEET)]!);
  for (let i = 0; own.length < FEWEST && i < FEWEST; i++) {
    const f = Math.floor(((i + 0.5) * end) / FEWEST);
    if (own.every((x) => Math.abs(x - f) >= near)) own.push(f);
  }
  return own.sort((a, b) => a - b);
}

const Words = z.looseObject({ font: z.string().optional(), text: z.string().optional() });
// as much of a batch as tells what it is about
export const Ops = z.object({
  ops: z.array(
    Words.extend({
      op: z.string(),
      id: z.string().optional(),
      as: z.string().optional(),
      // of a ready piece
      style: z.string().optional().catch(undefined),
      name: z.string().optional(),
      texts: z.array(z.string()).optional().catch(undefined),
      // of shots dressed, and with what
      ids: z.array(z.string()).optional().catch(undefined),
      effects: z.unknown().optional(),
      mask: z.unknown().optional(),
      props: Words.optional(),
    }),
  ),
});

const WHOLE = new Set(["resize", "project", "template"]);
const CAPTIONS = new Set(["caption_style", "edit_caption", "replace_in_captions"]);
const PLAIN = new Set(["volume", "in", "speed", "fadeIn", "fadeOut"]);
// the frames that show what an edit did to words and pictures; none for a cut or a fade.
// had are the clips there were before it
export function momentsAfter(tl: Timeline, input: unknown, had: ReadonlySet<string>) {
  const ops = Ops.safeParse(input).data?.ops ?? [];
  if (ops.some((o) => WHOLE.has(o.op))) return moments(tl);
  const redone = new Set(
    ops.flatMap((o) =>
      o.op === "update" && Object.keys({ ...o.props }).some((k) => !PLAIN.has(k)) ? o.id : [],
    ),
  );
  // a changing speed is no other picture
  const dressed = ops.filter((o) => o.op === "dress" && (o.effects || o.mask));
  const worn = (c: Clip) =>
    isFootage(c) && dressed.some((o) => !o.ids || o.ids.includes(c.id) || !had.has(c.id));
  const captions = ops.filter((o) => CAPTIONS.has(o.op)).map((o) => o.id);
  if (captions.length) {
    // a look they share is judged by the first few
    const all = captionsOf(tl);
    const own = all.filter((c) => captions.includes(c.id));
    return momentsOf((own.length ? own : all).slice(0, 3));
  }
  const added = ops.some((o) => o.op === "add" || o.op === "title");
  const clips = [...tl.store.allClips()].filter(isVisual);
  return momentsOf(
    clips.filter(
      (c) => redone.has(c.id) || worn(c) || (added && !had.has(c.id) && c.type !== "video"),
    ),
  );
}
