import { useSyncExternalStore } from "react";
import type { Session } from "./session";

// draws again after any change
export const useAll = (s: Session) => useSyncExternalStore(s.subscribe, s.getVersion, s.getVersion);
// not for every letter that is typed
export const useSteps = (s: Session) => useSyncExternalStore(s.subscribe, s.getSteps, s.getSteps);
