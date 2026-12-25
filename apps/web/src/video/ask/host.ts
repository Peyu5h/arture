import { type Host, levelsOf, soundIn } from "@arture/ai-client/video";
import { clipSize } from "@arture/video/media";
import { localDocs } from "@/lib/local-docs";
import type { Session } from "../session";

const pen = document.createElement("canvas").getContext("2d")!;

// what the agent's tools need to know from this page
export function hostOf(session: Session): Host {
  const { store } = session.tl;
  const title = localDocs.get(session.id)?.title;
  return {
    size: (c) => clipSize(pen, c, store.project, "asset" in c ? store.asset(c.asset) : undefined),
    sound: (asset, from, to) =>
      session.missing.has(asset) ? null : session.peaks.stretch(asset, from, to),
    playhead: session.player.frame,
    name: title === "Untitled video" ? undefined : title,
  };
}

export const soon = <T>(p: Promise<T>, ms: number) =>
  Promise.race([p, new Promise<undefined>((r) => setTimeout(r, ms))]);

// measures the sound of a clip, or of all of them; what takes longer goes on by itself
export async function listen(session: Session, ms: number, id?: string) {
  const { fps } = session.tl.store.project;
  const host = hostOf(session);
  for (const { clip } of soundIn(session.tl, id)) levelsOf(clip, fps, host);
  await soon(session.peaks.measured(), ms);
}
