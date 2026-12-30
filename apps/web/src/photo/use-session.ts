import { useSyncExternalStore } from "react";
import type { Session } from "./session";

export const useSession = (s: Session) =>
  useSyncExternalStore(s.subscribe, s.getVersion, s.getVersion);
