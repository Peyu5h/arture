import { type RefObject, useEffect, useSyncExternalStore } from "react";
import type { Session } from "./session";

// re-renders the caller after any change to the edit, the selection or a drag
export const useSession = (s: Session) =>
  useSyncExternalStore(s.subscribe, s.getVersion, s.getVersion);

export const usePlaying = (s: Session) =>
  useSyncExternalStore(s.player.subscribe, s.player.getState, s.player.getState);

// moves something with the playhead by touching the element, not by rendering
export function useFrame<T extends HTMLElement>(
  s: Session,
  ref: RefObject<T | null>,
  draw: (el: T, frame: number) => void,
) {
  useEffect(() => {
    const run = (f: number) => ref.current && draw(ref.current, f);
    run(s.player.frame);
    return s.player.onFrame(run);
  });
}
