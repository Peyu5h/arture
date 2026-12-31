import { toast } from "@arture/ui";
import { type Asset, endOf, sourceAt, sourceFrames } from "@arture/video";
import { reversible, type Taken } from "./clip-actions";
import type { Ctx } from "./commands";
import { runBackward } from "./export/run";
import { remake } from "./remake";
import type { Session } from "./session";

// seconds kept on either side of what is used, to trim or fade into later
const SPARE = 1;
const SAID = {
  doing: "Reversing the clip",
  done: "Reversed",
  failed: "That could not be reversed",
};

export function reverse(c: Ctx) {
  for (const clip of reversible(c)) void turnBack(c.session, clip);
}

async function turnBack(session: Session, clip: Taken) {
  const { store } = session.tl;
  const asset = store.asset(clip.asset);
  if (!asset) return;
  const known = asset.backward ? asset.backward.of : madeOf(session, clip, asset)?.id;
  if (known && store.asset(known)) return put(session, clip.id, known);
  const { fps, first, last } = used(session, clip);
  // on whole frames, so nothing is lost at either end
  const from = Math.max(0, Math.floor(first) - SPARE * fps) / fps;
  const to = Math.min(sourceFrames(asset, fps), Math.ceil(last) + SPARE * fps) / fps;
  const made = await remake(session, {
    id: clip.id,
    asset,
    said: SAID,
    run: (blob, onProgress) => runBackward(blob, { from, to }, onProgress),
    name: `${asset.name.replace(/\.\w+$/, "")}, reversed.mp4`,
    made: { backward: { of: asset.id, from, to } },
  });
  if (made) put(session, clip.id, made.id, made);
}

function put(session: Session, id: string, asset: string, fresh?: Asset) {
  const { store } = session.tl;
  // it may have been cut or removed while the file was written
  if (!store.clip(id)) return;
  const r = session.apply("Reverse", [
    ...(fresh && !store.asset(asset) ? [{ op: "add_asset" as const, asset: fresh }] : []),
    { op: "reverse", id, asset },
  ]);
  if (r.errors[0]) toast(SAID.failed, { description: r.errors[0].message });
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
