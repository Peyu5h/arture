import { toast } from "@arture/ui";
import { type Asset, sourceFrames, type TimelineOpInput, type TrackKind } from "@arture/video";
import { fingerprint, probe } from "@arture/video/media";
import { typeInto } from "./choose";
import { media } from "./media-store";
import type { Session } from "./session";

export const ACCEPT = "video/*,audio/*,image/*,.mkv,.mov,.m4a";
export interface Drop {
  start: number;
  trackId?: string;
  insert?: boolean;
  // makes a track for it
  newTrack?: Exclude<TrackKind, "caption">;
  // where on the picture, in project pixels from its middle
  at?: { x: number; y: number };
}

const PHOTO_SECONDS = 5;

export const lengthOf = (a: Asset, fps: number) =>
  a.kind === "image" ? PHOTO_SECONDS * fps : sourceFrames(a, fps);

// the first footage decides the shape of an untouched project, so a phone clip opens upright
function shapeFor(session: Session, a: Asset): TimelineOpInput[] {
  const { project, end } = session.tl.store;
  if (end || a.kind === "audio" || !a.w || !a.h || project.w !== 1920 || project.h !== 1080)
    return [];
  const k = 1080 / Math.min(a.w, a.h);
  const even = (n: number) => Math.min(7680, Math.round((n * k) / 2) * 2);
  return [{ op: "project", props: { w: even(a.w), h: even(a.h) } }];
}

// puts media on the timeline: where it was dropped, or at the playhead if there is room
export function place(
  session: Session,
  assets: Asset[],
  at?: Drop,
  // what has to be done for them in the same step
  before: TimelineOpInput[] = [],
) {
  const { store } = session.tl;
  const { fps } = store.project;
  const from = at?.start ?? session.player.frame;
  // pictures follow each other; music starts with them, not after them
  let next = from;
  const ops = [...before, ...(assets[0] ? shapeFor(session, assets[0]) : [])];
  if (at?.newTrack) ops.push({ op: "add_track", as: "tmp_track", kind: at.newTrack });
  const trackId = at?.newTrack ? "tmp_track" : at?.trackId;
  assets.forEach((a, i) => {
    const dur = lengthOf(a, fps);
    ops.push({
      op: "add",
      as: `tmp_${i}`,
      type: a.kind,
      start: a.kind === "audio" ? from : next,
      dur,
      props: { asset: a.id },
      ...(trackId && { trackId }),
      ...(at?.insert && { insert: true }),
    });
    if (a.kind !== "audio") next += dur;
  });
  const r = session.apply("Add media", ops);
  if (r.errors[0]) toast("That could not be added", { description: r.errors[0].message });
  reveal(
    session,
    assets.flatMap((_, i) => r.ids[`tmp_${i}`] ?? []),
  );
  // a whole import selected at once is only noise
  if (assets.length > 1) session.tl.select([]);
}

// selects what was just made and shows it, so an add at the far end is not a silent one
export function reveal(session: Session, ids: string[]) {
  const first = ids[0] ? session.tl.store.clip(ids[0]) : undefined;
  if (!first) return;
  session.tl.select(ids);
  const f = session.player.frame;
  if (!session.player.getState().playing && (f < first.start || f >= first.start + first.dur))
    session.player.seek(first.start);
}

// reads one file and keeps it on this device. it is in the project once `ops` are applied
export async function read(session: Session, file: File, more: Partial<Asset> = {}) {
  const [id, r] = await Promise.all([fingerprint(file), probe(file)]);
  if (!r.ok) return r;
  void media.put(id, file).then((kept) => {
    if (!kept.ok) toast(file.name, { description: kept.error });
  });
  session.found(id);
  const known = session.tl.store.asset(id);
  const { name, size: bytes } = file;
  const asset: Asset = known ?? {
    ...{ ...r.media, id, type: "asset", name, bytes, addedAt: Date.now() },
    ...more,
  };
  const ops: TimelineOpInput[] = known ? [] : [{ op: "add_asset", asset }];
  return { ok: true as const, asset, ops };
}

// the same for a file of the person's own, with a word about it when it is no media
export async function readFile(session: Session, file: File) {
  const r = await read(session, file);
  if (r.ok) return r;
  toast(`${file.name} was not added`, { description: r.error });
  return null;
}

// reads files and lists them in the project
export async function addFiles(session: Session, files: File[], at?: Drop | "timeline") {
  const wasEmpty = !session.tl.store.end;
  const added: Asset[] = [];
  for (const f of files) session.importing.add(f.name);
  session.changed();
  for (const file of files) {
    const r = await readFile(session, file);
    if (r?.ops.length) session.apply("Import", r.ops);
    if (r) added.push(r.asset);
    session.importing.delete(file.name);
    session.changed();
  }
  // a template is waiting for them
  if (!at && [...session.tl.store.allClips()].some((c) => c.type === "image" && c.slot))
    return (await import("./panel/template")).fillIn(session, added);
  // a first import goes straight onto the timeline; later ones wait in the panel to be placed
  if (added.length && (at || wasEmpty)) place(session, added, at === "timeline" ? undefined : at);
}

export function addText(
  session: Session,
  props: {
    text: string;
    size: number;
    font?: string;
    weight?: number;
    background?: string;
    y?: number;
  },
) {
  const { fps, w } = session.tl.store.project;
  const r = session.apply("Add text", [
    {
      op: "add",
      as: "tmp_text",
      type: "text",
      start: session.player.frame,
      dur: 3 * fps,
      props: { ...props, w: Math.round(w * 0.86) },
    },
  ]);
  // ready to be typed over
  if (r.ids.tmp_text) typeInto(session, r.ids.tmp_text);
}
