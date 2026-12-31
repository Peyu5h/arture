import { applyOps, type Clip, endOf, type Timeline, type TimelineOpInput } from "@arture/video";
import { check, type Issue } from "./check";
import type { Host } from "./host";
import { outline } from "./read";
import { writeReady } from "./ready";
import { EditTimeline, OPS, WHOLE, WholeOp } from "./schema";
import { inSeconds, secs, toFrames } from "./units";
import { fillOf, writeOut } from "./whole";

type Raw = Record<string, unknown> & { op: string };
type OpError = { op: number; error: string };
type Ids = Record<string, string>;
// ops the document takes at once
const MOST = 500;

// what a person would write is put where the op has it: a property beside "props", a file by name
function loosen(raw: Raw, tl: Timeline): Raw | string {
  const schema = OPS.get(raw.op);
  if (!schema || !("props" in schema.shape)) return raw;
  const { op, props = {}, ...rest } = raw;
  const known = Object.entries(rest).filter(([k]) => k in schema.shape);
  const loose = Object.entries(rest).filter(([k]) => !(k in schema.shape));
  const all = { ...Object.fromEntries(loose), ...(props as object) } as Record<string, unknown>;
  if (typeof all.asset === "string" && !tl.store.asset(all.asset)) {
    const files = tl.store.assets();
    const file =
      files.find((f) => f.name === all.asset && f.kind === raw.type) ??
      files.find((f) => f.name === all.asset);
    if (!file) {
      const names = files.map((f) => `"${f.name}"`).join(", ") || "none";
      return `no file "${all.asset}"; the files are: ${names}`;
    }
    all.asset = file.id;
  }
  return { op, ...Object.fromEntries(known), props: all };
}

// ids are twelve random letters: one that is a single letter off can only mean its neighbour
function meant(id: unknown, tl: Timeline, ids: Ids) {
  if (typeof id !== "string" || id.length < 12 || ids[id] || tl.store.clip(id)) return id;
  const near = [...tl.store.allClips()].filter(
    (c) => c.id.length === id.length && [...id].filter((l, i) => l !== c.id[i]).length === 1,
  );
  return near.length === 1 ? near[0]!.id : id;
}

// "fill" and "fit" stand for the scale that does it in the shape the video has by then
function scaled(raw: Raw, word: "fill" | "fit", tl: Timeline, ids: Ids): Raw | string {
  const props = raw.props as Record<string, unknown>;
  const id = typeof raw.id === "string" ? (ids[raw.id] ?? raw.id) : "";
  const clip = tl.store.clip(id);
  const file = tl.store.asset(String(props.asset ?? (clip && "asset" in clip ? clip.asset : "")));
  if (!file?.w || !file.h) return `scale "${word}" is for videos and images`;
  const scale = word === "fill" ? fillOf(file, tl.store.project) : 1;
  return { ...raw, props: { x: 0, y: 0, ...props, scale } };
}

// an edge pulled to the end of the picture, wherever the ops before it have put that
const FINAL = "picture";
function pictureEnd(tl: Timeline) {
  const seen = tl.store.tracks("visual").flatMap((t) => (t.hidden ? [] : tl.store.clips(t.id)));
  return Math.max(0, ...seen.map(endOf)) / tl.store.project.fps;
}

// all of a batch on one timeline; ops that belong together stay in one batch of the document
function run(tl: Timeline, ops: readonly Raw[], host: Host) {
  const ids: Ids = {};
  const errors: OpError[] = [];
  const { fps } = tl.store.project;
  let held: { op: TimelineOpInput; at: number }[] = [];
  const flush = () => {
    if (!held.length) return;
    const r = applyOps(tl, { label: "edit", ops: held.map((h) => h.op) }, { origin: "ai", ids });
    for (const e of r.errors) {
      const at = held[e.index]?.at;
      // one badly written op fails the whole batch, so each says what is wrong with it
      if (at === undefined) errors.push(...held.flatMap(misread));
      else errors.push({ op: at, error: inSeconds(e.message, fps) });
    }
    held = [];
  };
  const wide = (asked: Raw) => {
    const named = Array.isArray(asked.ids) && asked.ids.map((id) => ids[id] ?? meant(id, tl, ids));
    const op = WholeOp.safeParse(named ? { ...asked, ids: named } : asked);
    if (!op.success) return said(op.error);
    const apply = (all: TimelineOpInput[]) => {
      const own: Ids = {};
      for (let k = 0; k < all.length; k += MOST) {
        const part = { label: "edit", ops: all.slice(k, k + MOST) };
        const [e] = applyOps(tl, part, { origin: "ai", ids: own }).errors;
        if (e) return inSeconds(e.message, fps);
      }
      return null;
    };
    const written =
      op.data.op === "template" ? writeReady(tl, op.data, apply) : writeOut(tl, op.data, host);
    return typeof written === "string" ? written : apply(written);
  };
  // what is wrong with an op, or null when it is on its way
  const take = (given: Raw, at: number) => {
    const asked = "id" in given ? { ...given, id: meant(given.id, tl, ids) } : given;
    if (WHOLE.has(asked.op) || asked.to === FINAL) flush();
    if (WHOLE.has(asked.op)) return wide(asked);
    const raw = loosen(asked.to === FINAL ? { ...asked, to: pictureEnd(tl) } : asked, tl);
    if (typeof raw === "string") return raw;
    const word = (raw.props as Record<string, unknown> | undefined)?.scale;
    if (word === "fill" || word === "fit") flush();
    const op = word === "fill" || word === "fit" ? scaled(raw, word, tl, ids) : raw;
    if (typeof op === "string") return op;
    held.push({ op: toFrames(op, fps) as TimelineOpInput, at });
    return null;
  };
  tl.transact(() => {
    ops.forEach((op, i) => {
      const error = take(op, i + 1);
      if (error) errors.push({ op: i + 1, error });
    });
    flush();
  }, "ai");
  return { ids, errors };
}

function misread({ op, at }: { op: TimelineOpInput; at: number }): OpError[] {
  const r = OPS.get(op.op)?.safeParse(op);
  return r && !r.success ? [{ op: at, error: said(r.error) }] : [];
}
const said = (e: { issues: { path: PropertyKey[]; message: string }[] }) =>
  e.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");

const clipsOf = (tl: Timeline) => new Map([...tl.store.allClips()].map((c) => [c.id, c]));
// clips that are new or not as they were
function changedSince(before: Map<string, Clip>, tl: Timeline) {
  const now = [...tl.store.allClips()];
  return now.filter((c) => JSON.stringify(before.get(c.id)) !== JSON.stringify(c)).map((c) => c.id);
}

// one batch of the agent, one undo step. it is tried on a copy first, so a batch with a mistake
// in it leaves the timeline as it was, and every time in it still means what it meant
export function editTimeline(
  tl: Timeline,
  input: unknown,
  host: Host,
  // what was wrong before the request, which is not the agent's to mend
  known: ReadonlySet<string> = new Set(),
) {
  const batch = EditTimeline.safeParse(input);
  if (!batch.success) return { ok: false as const, error: said(batch.error) };
  const { ops } = batch.data as { ops: Raw[] };
  const strange = ops.flatMap((o, i) =>
    OPS.has(o.op) || WHOLE.has(o.op) ? [] : [{ op: i + 1, error: `there is no op "${o.op}"` }],
  );
  const tried = strange.length ? { errors: strange } : run(tl.copy(), ops, host);
  if (tried.errors.length)
    return {
      ok: false as const,
      errors: tried.errors,
      next: "Nothing was changed. Send the whole batch again with these corrected.",
    };
  const before = clipsOf(tl);
  const { ids } = run(tl, ops, host);
  return {
    ok: true as const,
    applied: ops.length,
    long: secs(tl.store.end, tl.store.project.fps),
    ids,
    changed: changedSince(before, tl),
    issues: wrong(tl, host, known),
    timeline: outline(tl, { ...host, playhead: undefined, name: undefined }, { sound: false }),
  };
}

const wrong = (tl: Timeline, host: Host, known: ReadonlySet<string>) =>
  check(tl, host)
    .filter((i: Issue) => !known.has(i.key))
    .slice(0, 10)
    .map((i) => i.message);
