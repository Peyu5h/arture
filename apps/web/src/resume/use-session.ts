import { useSyncExternalStore } from "react";
import type { ResumeSession } from "./session";

// draws again after every change
export function useSession(s: ResumeSession) {
  useSyncExternalStore(s.subscribe, s.getVersion, s.getVersion);
  return s;
}
