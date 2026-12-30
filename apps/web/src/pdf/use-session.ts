import { useSyncExternalStore } from "react";
import type { PdfSession } from "./session";

export const useSession = (s: PdfSession) =>
  useSyncExternalStore(s.subscribe, s.getVersion, s.getVersion);
