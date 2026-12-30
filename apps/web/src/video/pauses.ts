import { heard, pausesOf, writeOut } from "@arture/ai-client/video";
import { toast } from "@arture/ui";
import type { Clip } from "@arture/video";
import { hostOf, listen } from "./ask/host";
import type { Session } from "./session";

// what one step of the document takes at once
const MOST = 500;

// takes the silences out of somebody talking and closes up, with what is shown over it
export async function cutPauses(session: Session, clip: Clip) {
  const { tl } = session;
  const { fps } = tl.store.project;
  session.player.pause();
  await listen(session, 60_000, clip.id);
  const now = tl.store.clip(clip.id);
  if (!now || !("asset" in now) || !heard(now, tl.store.asset(now.asset))) return;
  const host = hostOf(session);
  const pauses = pausesOf(now, fps, host);
  if (!pauses?.length) {
    toast(pauses ? "There are no pauses to cut" : "The sound could not be measured", {
      description: pauses ? "Silences of half a second and more are looked for." : undefined,
    });
    return;
  }
  const sound = now.type === "audio" ? [now.trackId] : undefined;
  const ops = writeOut(tl, { op: "cut", ranges: pauses.map(([a, b]) => [a, b]), sound }, host);
  if (typeof ops === "string") return void toast("That could not be cut", { description: ops });
  const was = tl.store.end;
  let wrong: string | undefined;
  tl.transact(() => {
    for (let i = 0; i < ops.length; i += MOST)
      wrong ??= session.apply("Cut the pauses", ops.slice(i, i + MOST)).errors[0]?.message;
  }, "local");
  if (wrong) return void toast("Some pauses were not cut", { description: wrong });
  const less = ((was - tl.store.end) / fps).toFixed(1);
  toast(`Cut ${pauses.length} ${pauses.length === 1 ? "pause" : "pauses"}`, {
    description: `The video is ${less} s shorter. Undo brings them back.`,
  });
}
