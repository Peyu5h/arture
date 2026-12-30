import { toast } from "@arture/ui";
import { type Asset, endOf, sourceAt, sourceFrames } from "@arture/video";
import { fingerprint, probe } from "@arture/video/media";
import { reversible, type Taken } from "./clip-actions";
import type { Ctx } from "./commands";
import { runBackward } from "./export/run";
import { keep, media } from "./media-store";
import type { Session } from "./session";

// seconds kept on either side of what is used, to trim or fade into later
const SPARE = 1;
const ALWAYS = Number.POSITIVE_INFINITY;
const working = new Set<string>();
// one at a time, since each holds many pictures in memory
let line: Promise<unknown> = Promise.resolve();

export function reverse(c: Ctx) {
  for (const clip of reversible(c)) void turnBack(c.session, clip);
}

async function turnBack(session: Session, clip: Taken) {
  const { store } = session.tl;
  const asset = store.asset(clip.asset);
  if (!asset || working.has(clip.id)) return;
  const known = asset.backward ? asset.backward.of : madeOf(session, clip, asset)?.id;
  if (known && store.asset(known)) return put(session, clip.id, known);
  working.add(clip.id);
  if (working.size > 1)
    toast("Reversing the clip", {
      ...{ id: clip.id, description: "It waits for the one before.", duration: ALWAYS },
    });
  const turn = line.then(() => make(session, clip, asset));
  line = turn.catch(() => {});
  try {
    const made = await turn;
    if (made) put(session, clip.id, made.id, made);
  } catch (e) {
    failed(e instanceof Error ? e.message : String(e));
  } finally {
    toast.dismiss(clip.id);
    working.delete(clip.id);
  }
}

const failed = (description: string) => void toast("That could not be reversed", { description });

function put(session: Session, id: string, asset: string, fresh?: Asset) {
  // it may have been cut or removed while the file was written
  if (!session.tl.store.clip(id)) return;
  const r = session.apply("Reverse", [
    ...(fresh && !session.tl.store.asset(asset)
      ? [{ op: "add_asset" as const, asset: fresh }]
      : []),
    { op: "reverse", id, asset },
  ]);
  if (r.errors[0]) failed(r.errors[0].message);
}

const used = (session: Session, c: Taken) => {
  const { fps } = session.tl.store.project;
  return { fps, first: c.in, last: sourceAt(c, endOf(c)) };
};
// one written before that reaches far enough
function madeOf(session: Session, c: Taken, { id }: Asset) {
  const { fps, first, last } = used(session, c);
  return session.tl.store
    .assets()
    .find(
      ({ backward: b }) => b?.of === id && b.from * fps <= first + 0.5 && b.to * fps >= last - 0.5,
    );
}

async function make(session: Session, clip: Taken, asset: Asset): Promise<Asset | null> {
  if (session.closed) return null;
  const { fps, first, last } = used(session, clip);
  const blob = await media.get(asset.id);
  if (!blob) {
    toast(`${asset.name} is not on this device`, { description: "Import it again first." });
    return null;
  }
  // on whole frames, so nothing is lost at either end
  const from = Math.max(0, Math.floor(first) - SPARE * fps) / fps;
  const to = Math.min(sourceFrames(asset, fps), Math.ceil(last) + SPARE * fps) / fps;
  let gone = false;
  const stop = () => {
    gone = true;
    job.cancel();
  };
  const say = (part: number) =>
    toast("Reversing the clip", {
      id: clip.id,
      description: `${Math.round(part * 100)}%. You can go on editing.`,
      duration: ALWAYS,
      action: { label: "Cancel", onClick: stop },
    });
  const job = runBackward(blob, { from, to }, (part) => {
    if (!gone) say(part);
  });
  say(0);
  // nobody is left to use it when the video is closed
  const off = session.onClose(stop);
  const r = await job.result;
  off();
  if (!r.ok) {
    if (!r.cancelled) failed(r.error);
    return null;
  }
  const [id, probed] = await Promise.all([fingerprint(r.file), probe(r.file)]);
  if (!probed.ok) {
    r.done();
    failed(probed.error);
    return null;
  }
  const kept = await keep(id, r.file);
  r.done();
  if (!kept.ok) toast("Reversed", { description: kept.error });
  session.found(id);
  return {
    ...{
      ...probed.media,
      id,
      type: "asset",
      name: `${asset.name.replace(/\.\w+$/, "")}, reversed.mp4`,
    },
    ...{ bytes: r.file.size, addedAt: Date.now(), backward: { of: asset.id, from, to } },
    ...(asset.credit && { credit: asset.credit }),
  };
}
