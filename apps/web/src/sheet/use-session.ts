import { useSyncExternalStore } from "react";
import type { Session } from "./session";

// one value of an open workbook; it has to be the same one while nothing changed
export const useSheet = <T>(s: Session, read: (s: Session) => T): T =>
  useSyncExternalStore(
    s.subscribe,
    () => read(s),
    () => read(s),
  );
// everything, after any change
export const useAll = (s: Session) => useSyncExternalStore(s.subscribe, s.getVersion, s.getVersion);
