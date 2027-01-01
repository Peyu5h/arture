import type { Words } from "@arture/search/meaning";
import type { Kind, Starter } from "@arture/templates/starters";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { meanings } from "@/lib/meanings";

type Library = typeof import("@arture/templates/starters");

// files to begin from, and the search over them, by words and by what they mean
export function useLibrary(query: string, kind: Kind | undefined, group: string | undefined) {
  const [lib, setLib] = useState<Library>();
  const [words, setWords] = useState<Words>();
  useEffect(() => {
    let live = true;
    import("@arture/templates/starters").then(
      (m) => live && setLib(m),
      () => {},
    );
    void meanings().then((w) => live && setWords(w));
    return () => {
      live = false;
    };
  }, []);
  const q = useDeferredValue(query.trim());
  return useMemo(() => {
    if (!lib) return null;
    const all = kind ? lib.startersOf(kind) : lib.STARTERS;
    const groups = [...new Set(all.map((s) => s.group))];
    const mine = (s: Starter) => !group || s.group === group;
    if (!q) return { groups, found: all.filter(mine), sure: all.length };
    return { groups, ...lib.findStarters(q, { kind, group }, words) };
  }, [lib, q, kind, group, words]);
}
