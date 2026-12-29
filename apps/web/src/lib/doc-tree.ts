import type { LocalDoc } from "./local-docs";

export type Branch = { doc: LocalDoc; pages: Branch[] };

const byTitle = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

// the documents a page is kept under, the outermost first
export function pathTo(docs: readonly LocalDoc[], id: string): LocalDoc[] {
  const path: LocalDoc[] = [];
  const of = (p?: string) => docs.find((d) => d.id === p);
  // two tabs can each move one page into the other
  for (let d = of(of(id)?.parent); d && d.id !== id && !path.includes(d); d = of(d.parent))
    path.unshift(d);
  return path;
}

// by name, so that nothing jumps while a page is being written
export function treeOf(docs: readonly LocalDoc[]): Branch[] {
  const pages = docs.filter((d) => d.kind === "doc");
  const under = new Map<string | undefined, LocalDoc[]>();
  for (const d of pages) {
    const path = pathTo(pages, d.id);
    const ring = path[0]?.parent && pages.some((p) => p.id === path[0]!.parent);
    const parent = ring ? undefined : path.at(-1)?.id;
    under.set(parent, [...(under.get(parent) ?? []), d]);
  }
  const grow = (id?: string): Branch[] =>
    (under.get(id) ?? [])
      .sort((a, b) => byTitle.compare(a.title, b.title))
      .map((doc) => ({ doc, pages: grow(doc.id) }));
  return grow();
}

// a page cannot be kept under itself or anything it holds
export const canHold = (docs: readonly LocalDoc[], parent: string, id: string) =>
  parent !== id && !pathTo(docs, parent).some((d) => d.id === id);
