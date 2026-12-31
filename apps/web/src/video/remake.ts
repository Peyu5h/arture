import { toast } from "@arture/ui";
import type { Asset } from "@arture/video";
import { fingerprint, probe } from "@arture/video/media";
import type { Writing } from "./export/run";
import { keep, media } from "./media-store";
import type { Session } from "./session";

const ALWAYS = Number.POSITIVE_INFINITY;
const working = new Set<string>();
// one at a time, since each holds many pictures in memory
let line: Promise<unknown> = Promise.resolve();

export interface Remake {
  // the clip it is for, which can wait for one file at a time
  id: string;
  asset: Asset;
  // "Reversing the clip", "Reversed" and "That could not be reversed"
  said: { doing: string; done: string; failed: string };
  run: (blob: Blob, onProgress: (part: number) => void) => Writing;
  name: string;
  made: Partial<Asset>;
}

// writes a changed copy of a file beside it, while editing goes on; null when that did not work,
// which has been said by then
export async function remake(session: Session, job: Remake): Promise<Asset | null> {
  const { id, said } = job;
  if (working.has(id)) return null;
  working.add(id);
  if (working.size > 1)
    toast(said.doing, { id, description: "It waits for the one before.", duration: ALWAYS });
  const turn = line.then(() => make(session, job));
  line = turn.catch(() => {});
  try {
    return await turn;
  } catch (e) {
    toast(said.failed, { description: e instanceof Error ? e.message : String(e) });
    return null;
  } finally {
    toast.dismiss(id);
    working.delete(id);
  }
}

async function make(session: Session, { id, asset, said, ...job }: Remake): Promise<Asset | null> {
  if (session.closed) return null;
  const blob = await media.get(asset.id);
  if (!blob) {
    toast(`${asset.name} is not on this device`, { description: "Import it again first." });
    return null;
  }
  let gone = false;
  const stop = () => {
    gone = true;
    writing.cancel();
  };
  const say = (part: number) =>
    toast(said.doing, {
      id,
      description: `${Math.round(part * 100)}%. You can go on editing.`,
      duration: ALWAYS,
      action: { label: "Cancel", onClick: stop },
    });
  const writing = job.run(blob, (part) => {
    if (!gone) say(part);
  });
  say(0);
  // nobody is left to use it when the video is closed
  const off = session.onClose(stop);
  const r = await writing.result;
  off();
  if (!r.ok) {
    if (!r.cancelled) toast(said.failed, { description: r.error });
    return null;
  }
  const [made, probed] = await Promise.all([fingerprint(r.file), probe(r.file)]);
  if (!probed.ok) {
    r.done();
    toast(said.failed, { description: probed.error });
    return null;
  }
  const kept = await keep(made, r.file);
  r.done();
  if (!kept.ok) toast(said.done, { description: kept.error });
  session.found(made);
  return {
    ...probed.media,
    id: made,
    type: "asset",
    name: job.name,
    bytes: r.file.size,
    addedAt: Date.now(),
    ...job.made,
    ...(asset.credit && { credit: asset.credit }),
  };
}
