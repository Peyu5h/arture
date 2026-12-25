import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";
const watch = (changed: () => void) => {
  const m = matchMedia(QUERY);
  m.addEventListener("change", changed);
  return () => m.removeEventListener("change", changed);
};

// reduced motion for anything drawn in the first frame: motion's own hook answers differently on
// the server, and react keeps the server's markup when the two disagree
export const useStill = () =>
  useSyncExternalStore(
    watch,
    () => matchMedia(QUERY).matches,
    () => false,
  );
