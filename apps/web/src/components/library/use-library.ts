import type { Kind, Starter } from "@arture/templates/starters";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { useRelated } from "@/lib/use-related";

type Library = typeof import("@arture/templates/starters");

// files to begin from, and the search over them. words answer at once, what they mean a moment
// later; without a server that knows meanings the words alone do
export function useLibrary(query: string, kind: Kind | undefined, group: string | undefined) {
  const [lib, setLib] = useState<Library>();
  useEffect(() => {
    let live = true;
    import("@arture/templates/starters").then(
      (m) => live && setLib(m),
      () => {},
    );
    return () => {
      live = false;
    };
  }, []);
  const q = useDeferredValue(query.trim());
  const { related } = useRelated(q);
  const ideas = related?.ideas;
  return useMemo(() => {
    if (!lib) return null;
    const all = kind ? lib.startersOf(kind) : lib.STARTERS;
    const groups = [...new Set(all.map((s) => s.group))];
    const mine = (s: Starter) => !group || s.group === group;
    if (!q) return { groups, found: all.filter(mine), sure: all.length };
    const filters = { kind, group };
    return {
      groups,
      ...lib.findStarters(
        q,
        filters,
        ideas?.map(([name]) => name),
      ),
    };
  }, [lib, q, kind, group, ideas]);
}
