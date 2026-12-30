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
const working = new Set<string>();

export async function reverse(c: Ctx) {
  for (const clip of reversible(c)) await turnBack(c.session, clip);
}

async function turnBack(session: Session, clip: Taken) {
  const { store } = session.tl;
  const asset = store.asset(clip.asset);
  if (!asset || working.has(clip.id)) return;
  const known = asset.backward ? asset.backward.of : madeOf(session, clip, asset)?.id;
  if (known && store.asset(known)) return put(session, clip.id, known);
  working.add(clip.id);
  try {
    const made = await make(session, clip, asset);
    if (made) put(session, clip.id, made.id, made);
  } finally {
    working.delete(clip.id);
  }
}

function put(session: Session, id: string, asset: string, fresh?: Asset) {
  // it may have been cut or removed while the file was written
  if (!session.tl.store.clip(id)) return;
  const r = session.apply("Reverse", [
    ...(fresh && !session.tl.store.asset(asset)
      ? [{ op: "add_asset" as const, asset: fresh }]
      : []),
    { op: "reverse", id, asset },
  ]);
  if (r.errors[0]) toast("That could not be reversed", { description: r.errors[0].message });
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
  const say = (part: number) =>
    toast("Reversing the clip", {
      id: clip.id,
      description: `${Math.round(part * 100)}%. You can go on editing.`,
      duration: Number.POSITIVE_INFINITY,
      action: {
        label: "Cancel",
        onClick: () => {
          gone = true;
          job.cancel();
        },
      },
    });
  const job = runBackward(blob, { from, to }, (part) => {
    if (!gone) say(part);
  });
  say(0);
  const r = await job.result;
  toast.dismiss(clip.id);
  if (!r.ok) {
    if (!r.cancelled) toast("That could not be reversed", { description: r.error });
    return null;
  }
  const [id, probed] = await Promise.all([fingerprint(r.file), probe(r.file)]);
  if (!probed.ok) {
    toast("That could not be reversed", { description: probed.error });
    return null;
  }
  const kept = await keep(id, r.file);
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
