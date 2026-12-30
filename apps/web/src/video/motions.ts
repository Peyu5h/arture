import type { Loop, Motion, VisualClip } from "@arture/video";
import { KINDS, SPOKEN } from "@arture/video/library";
import type { Session } from "./session";

export type End = "enter" | "exit";
export const OTHER = { enter: "exit", exit: "enter" } as const;
export const most = (c: VisualClip, side: End) => Math.max(1, c.dur - (c[OTHER[side]]?.dur ?? 0));

// gives clips a way to come or go, or takes it away, and shows the middle of it
export function setMotion(
  session: Session,
  clips: readonly VisualClip[],
  side: End,
  next: Partial<Motion> | null,
) {
  const made = clips.map((c) => {
    if (!next) return null;
    const { type, dur, by, from }: Partial<Motion> = { ...c[side], ...next };
    if (!type) return null;
    const turned = next.type && next.type !== c[side]?.type ? next.from : from;
    return {
      type,
      dur: Math.min(most(c, side), dur ?? Math.round(session.tl.store.project.fps / 2)),
      // only where it means something
      ...(by && c.type === "text" && !SPOKEN.has(type) && { by }),
      ...(turned && KINDS[type].sides?.includes(turned) && { from: turned }),
    };
  });
  session.apply(
    side === "enter" ? "Entrance" : "Exit",
    clips.map((c, i) => ({ op: "update", id: c.id, props: { [side]: made[i] } })),
  );
  const [c, m] = [clips[0], made[0]];
  if (!c || !m || session.player.getState().playing) return;
  const half = Math.floor(m.dur / 2);
  session.player.seek(c.start + (side === "enter" ? half : c.dur - 1 - half));
}

export const setLoop = (session: Session, clips: readonly VisualClip[], loop: Loop | null) =>
  session.apply(
    "Loop",
    clips.map((c) => ({ op: "update", id: c.id, props: { loop } })),
  );
