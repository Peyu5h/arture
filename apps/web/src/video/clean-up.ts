import { toast } from "@arture/ui";
import type { Asset, Clip } from "@arture/video";
import { runClean } from "./export/run";
import { remake } from "./remake";
import type { Session } from "./session";

const SAID = {
  doing: "Taking out the noise",
  done: "The noise is out",
  failed: "The noise could not be taken out",
};

export const isClean = (session: Session, asset: string) =>
  !!session.tl.store.asset(asset)?.cleaned;

// every part of the same take changes together, or a cut between them would be heard
export async function cleanUp(session: Session, clip: Clip, on: boolean) {
  const { store } = session.tl;
  const asset = "asset" in clip ? store.asset(clip.asset) : undefined;
  if (!asset) return;
  if (!on) return asset.cleaned && put(session, asset.id, asset.cleaned.of, "Sound as it was");
  const known = store.assets().find((a) => a.cleaned?.of === asset.id);
  if (known) return put(session, asset.id, known.id, "Take out the noise");
  const made = await remake(session, {
    id: clip.id,
    asset,
    said: SAID,
    run: (blob, onProgress) => runClean(blob, asset.seconds, onProgress),
    name: `${asset.name.replace(/\.\w+$/, "")}, clean.mp4`,
    made: { cleaned: { of: asset.id }, kind: asset.kind },
  });
  if (made) put(session, asset.id, made.id, "Take out the noise", made);
}

function put(session: Session, from: string, to: string, label: string, fresh?: Asset) {
  const { store } = session.tl;
  const parts = [...store.allClips()].filter((c) => "asset" in c && c.asset === from);
  if (!parts.length) return;
  const r = session.apply(label, [
    ...(fresh && !store.asset(to) ? [{ op: "add_asset" as const, asset: fresh }] : []),
    ...parts.map((c) => ({ op: "replace" as const, id: c.id, asset: to })),
  ]);
  if (r.errors[0]) toast(SAID.failed, { description: r.errors[0].message });
}
