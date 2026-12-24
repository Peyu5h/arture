import type { Engine } from "@arture/engine";
import type { Node, NodeOf } from "@arture/schema";

// not among the origins undo keeps track of
const LIVE = "migration";

const pageOf = (e: Engine, id: string) => e.store.get(id) as NodeOf<"page"> | undefined;
const layersOf = (e: Engine, id: string) => e.store.descendants(id).map((x) => e.store.get(x)!);

// shows what a designer draws on a page of its own on the page of the design it is meant for,
// layer by layer. all of it becomes one undo step at the end, whoever else draws meanwhile
export function mirror(from: Engine, to: Engine, page: string) {
  const was = { background: pageOf(to, page)!.background, layers: layersOf(to, page) };
  let begun = false;
  const put = (background: unknown, layers: Node[]) => {
    for (const id of to.store.childIds(page)) to.removeNode(id);
    to.patchNode(page, { background });
    for (const n of layers) to.writeNode(n);
  };
  const show = (changed: ReadonlySet<string>) => {
    if (!to.store.has(page)) return;
    // what was there stays until there is something to see instead
    if (!begun && !from.store.childIds(page).length) return;
    to.transact(() => {
      if (!begun) put(pageOf(from, page)!.background, layersOf(from, page));
      else
        for (const id of changed) {
          const n = from.store.get(id);
          if (n?.type === "page") to.patchNode(id, { background: n.background });
          else if (n) to.writeNode(n);
          else if (to.store.has(id)) to.removeNode(id);
        }
      begun = true;
    }, LIVE);
  };
  const off = from.store.subscribe(show);
  const back = () => to.transact(() => put(was.background, was.layers), LIVE);
  return {
    // back to how the page was
    cancel() {
      off();
      if (begun && to.store.has(page)) back();
    },
    // keeps what is on the page now, with a few props of the page itself
    keep(props: Record<string, unknown>) {
      off();
      if (!to.store.has(page)) return;
      const now = { background: pageOf(to, page)!.background, layers: layersOf(to, page) };
      if (begun) back();
      to.transact(() => {
        if (begun) put(now.background, now.layers);
        to.patchNode(page, props);
      }, "ai");
    },
  };
}
