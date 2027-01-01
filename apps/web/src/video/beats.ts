import { measured, writeOut } from "@arture/ai-client/video";
import { toast } from "@arture/ui";
import type { ClipOf } from "@arture/video";
import { hostOf, listen } from "./ask/host";
import type { Session } from "./session";

// finds where the music beats, to see it and to let cuts stop there
export async function showBeats(session: Session, parts: readonly ClipOf<"audio">[], on: boolean) {
  const { store } = session.tl;
  const write = (list: readonly (readonly [string, number[] | null])[]) =>
    session.apply(
      on ? "Show the beat" : "Hide the beat",
      list.map(([id, beats]) => ({ op: "update", id, props: { beats } })),
    );
  if (!on) return void write(parts.map((c) => [c.id, null]));
  await Promise.all(parts.map((c) => listen(session, 60_000, c.id)));
  const host = hostOf(session);
  const found = parts.flatMap((p) => {
    const c = store.clip(p.id);
    const beats = c?.type === "audio" && measured(c, store.project.fps, host);
    return beats && beats.length ? [[p.id, beats] as const] : [];
  });
  if (found.length) write(found);
  else toast("No steady beat was found", { description: "It takes music with a clear pulse." });
}

export function cutToBeat(session: Session) {
  const ops = writeOut(session.tl, { op: "on_beat", every: 1 }, hostOf(session));
  const wrong = typeof ops === "string" ? ops : session.applyAll("Cut to the beat", ops);
  if (wrong) toast("The cuts were not moved", { description: wrong });
  else if (!ops.length) toast("The cuts are on the beat already");
}
