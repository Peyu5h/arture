import { useCallback, useSyncExternalStore } from "react";

// whether the window is at least that many px wide, also once it is made larger or smaller
export function useWide(px: number) {
  const query = `(min-width: ${px}px)`;
  const subscribe = useCallback(
    (l: () => void) => {
      const m = matchMedia(query);
      m.addEventListener("change", l);
      return () => m.removeEventListener("change", l);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => matchMedia(query).matches,
    () => true,
  );
}
