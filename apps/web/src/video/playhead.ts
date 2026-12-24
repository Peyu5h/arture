import type { Clip } from "@arture/video";
import { useSyncExternalStore } from "react";
import type { Session } from "./session";

// the frame of a clip under the playhead, or its nearest end: where a change of value goes
export const headIn = ({ player }: Session, clip: Clip) =>
  Math.max(0, Math.min(clip.dur - 1, player.frame - clip.start));

// the same, for showing values that change over time
export function useHeadIn(session: Session, clip: Clip) {
  const get = () => {
    if (!clip.keys) return 0;
    const at = headIn(session, clip);
    // a few times a second is as fast as numbers can be read
    return session.player.getState().playing ? at - (at % 6) : at;
  };
  return useSyncExternalStore(session.player.onFrame, get, get);
}
