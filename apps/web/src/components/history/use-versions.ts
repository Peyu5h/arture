import { useCallback, useEffect, useState } from "react";
import * as Y from "yjs";
import { localDocs } from "@/lib/local-docs";
import { type Version, versions } from "@/lib/versions";
import { clockOf, read } from "./restore";

const EVERY = 10 * 60_000;
// by then the small picture of a file has caught up with it
const DRAWN = 2500;

async function keep(file: string, doc: Y.Doc, name?: string) {
  const clock = clockOf(doc);
  // deleted a moment ago, or nothing in it yet
  if (!clock || !localDocs.get(file)) return;
  const [last] = await versions.list(file);
  if (last?.clock === clock) return name ? versions.note(last, { name }) : undefined;
  const thumb = localDocs.thumb(file);
  const made = { file, at: Date.now(), clock, ...(name && { name }), ...(thumb && { thumb }) };
  await versions.add(made, Y.encodeStateAsUpdate(doc));
  setTimeout(() => {
    const later = localDocs.thumb(file);
    if (later && later !== thumb) void versions.note(made, { thumb: later });
  }, DRAWN);
}

// keeps versions of a file: how it was when it was opened, then every ten minutes of work
export function useKeep(file: string, doc: Y.Doc | null | undefined) {
  useEffect(() => {
    if (!doc) return;
    // a browser that keeps nothing, as in a private window, has no history
    const save = () => void keep(file, doc).catch(() => {});
    const first = window.setTimeout(save, 1500);
    let last = Date.now();
    const changed = () => {
      if (Date.now() - last < EVERY) return;
      last = Date.now();
      save();
    };
    doc.on("update", changed);
    return () => {
      clearTimeout(first);
      doc.off("update", changed);
    };
  }, [file, doc]);
}

export type Past = {
  // null until they are read
  list: Version[] | null;
  save: (name?: string) => Promise<void>;
  // how it was. what is there now is kept first
  open: (v: Version) => Promise<Y.Doc | null>;
};

export function useVersions(file: string, doc: Y.Doc): Past {
  const [list, setList] = useState<Version[] | null>(null);
  useEffect(() => {
    let gone = false;
    const load = () =>
      versions.list(file).then(
        (l) => !gone && setList(l),
        () => !gone && setList([]),
      );
    void load();
    const off = versions.subscribe(load);
    return () => {
      gone = true;
      off();
    };
  }, [file]);
  const save = useCallback((name?: string) => keep(file, doc, name), [file, doc]);
  const open = useCallback(async (v: Version) => {
    const state = await versions.state(v);
    return state ? read(state) : null;
  }, []);
  return { list, save, open };
}
