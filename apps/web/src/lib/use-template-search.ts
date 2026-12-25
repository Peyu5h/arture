import type { Options, Result } from "@arture/search";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { useRelated } from "./use-related";

type Find = (query: string, options?: Options) => Result;
let index: Promise<Find> | undefined;

// the index comes the first time someone reaches for the field, not with the page
export function loadTemplateSearch() {
  index ??= import("@arture/templates/search").then((m) => m.findTemplates);
  index.catch(() => {
    index = undefined;
  });
  return index;
}

// what is typed, answered by words at once and by meaning a moment later. null until the index
// is here; hits carry the template's slug
export function useTemplateSearch(query: string, filters: Options["filters"], wanted = true) {
  const [find, setFind] = useState<{ find: Find }>();
  useEffect(() => {
    if (!wanted) return;
    let live = true;
    loadTemplateSearch().then(
      (f) => live && setFind({ find: f }),
      () => {},
    );
    return () => {
      live = false;
    };
  }, [wanted]);
  const q = useDeferredValue(query.trim());
  const { related } = useRelated(q);
  const near = related?.templates;
  const key = JSON.stringify(filters);
  return useMemo(
    () => find?.find(q, { filters: JSON.parse(key ?? "{}"), near, limit: 200 }) ?? null,
    [find, q, key, near],
  );
}
