import type { Clip } from "@arture/video";
import type { Session } from "./session";

// on the main track what follows a clip, and what is said over it, stays with it
export const setSpeed = (session: Session, clip: Clip, speed: number) =>
  void session.apply("Speed", [
    {
      op: "speed",
      id: clip.id,
      speed,
      ripple: clip.trackId === session.tl.store.tracks("visual")[0]?.id,
    },
  ]);
