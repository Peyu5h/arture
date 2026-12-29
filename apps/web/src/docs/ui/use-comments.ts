import { useCallback, useState, useSyncExternalStore } from "react";
import type * as Y from "yjs";

const nothing = () => () => {};

// what the page needs to know before the code for comments is there
export function useComments(ydoc: Y.Doc | undefined) {
  const [adding, setAdding] = useState(false);
  const [listing, setListing] = useState(false);
  const count = useSyncExternalStore(
    useCallback(
      (l) => {
        const map = ydoc?.getMap<Y.Map<unknown>>("comments");
        if (!map) return nothing();
        map.observeDeep(l);
        return () => map.unobserveDeep(l);
      },
      [ydoc],
    ),
    () => {
      const all = ydoc?.getMap<Y.Map<unknown>>("comments");
      return all ? [...all.values()].filter((t) => !t.get("done")).length : 0;
    },
    () => 0,
  );
  const [used, setUsed] = useState(false);
  // once in use it stays, so that a draft or a list never closes by itself
  if (!used && (count || adding || listing)) setUsed(true);
  return {
    count,
    used,
    adding,
    listing,
    add: useCallback(() => setAdding(true), []),
    added: useCallback(() => setAdding(false), []),
    list: setListing,
  };
}
