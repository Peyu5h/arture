import { type Clip, meanOf, type Ramp } from "@arture/video";
import type { Session } from "./session";

// on the main track what follows a clip, and what is said over it, stays with it
const follows = (session: Session, clip: Clip) =>
  clip.trackId === session.tl.store.tracks("visual")[0]?.id;

export const setSpeed = (session: Session, clip: Clip, speed: number) =>
  void session.apply("Speed", [
    ...("ramp" in clip && clip.ramp ? [{ op: "ramp" as const, id: clip.id, points: null }] : []),
    { op: "speed", id: clip.id, speed, ripple: follows(session, clip) },
  ]);

export const setRamp = (session: Session, clip: Clip, points: Ramp) =>
  void session.apply("Speed curve", [
    { op: "ramp", id: clip.id, points, ripple: follows(session, clip) },
  ]);

// the speeds as they are seen, where a ramp only holds them against each other
export function speedsOf(clip: { speed: number; ramp?: Ramp | undefined }): Ramp | null {
  if (!clip.ramp) return null;
  const by = clip.speed / meanOf(clip.ramp);
  return clip.ramp.map((p) => ({ ...p, speed: Math.min(10, Math.max(0.1, p.speed * by)) }));
}

export const spoken = (speed: number) => `${Math.round(speed * 100) / 100}×`;
