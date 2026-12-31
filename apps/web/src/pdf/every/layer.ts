import { Engine } from "@arture/engine";
import { type Node, newId } from "@arture/schema";
import type * as Y from "yjs";
import type { PageNode } from "../session";
import { LOOK } from "../text-size";
import { type Mark, marksOf } from "./marks";
import { type Every, readEvery } from "./settings";

const PLAIN = { visible: true, locked: false, sizingW: "fixed", sizingH: "fixed" } as const;
const CLEAR = "#ffffff00";

export function addMarks(engine: Engine, page: string, marks: readonly Mark[]) {
  for (const mark of marks) {
    const own = { id: newId(), type: "text", parentId: page, index: engine.indexFor(page) };
    engine.writeNode({ ...LOOK, ...PLAIN, ...mark, autoSize: "height", ...own } as Node);
  }
}

// what is set for every page, and the same as a small design for each of them, made again only
// when something of it changes
export class EveryPage {
  private made = new Map<string, { key: string; engine: Engine }>();
  private set: Every | null = null;
  private trying: Every = {};

  constructor(
    readonly map: Y.Map<unknown>,
    private pages: () => PageNode[],
  ) {}

  get settings(): Every {
    this.set ??= readEvery(this.map);
    return { ...this.set, ...this.trying };
  }
  changed = () => {
    this.set = null;
    this.trying = {};
  };
  // shown while a slider is dragged, until something is set
  try(part: Every) {
    this.trying = part;
  }

  marks(page: PageNode) {
    const pages = this.pages();
    const n = pages.findIndex((p) => p.id === page.id) + 1;
    return marksOf(this.settings, { w: page.w, h: page.h, n, count: pages.length });
  }

  // null when there is nothing
  on(page: PageNode): Engine | null {
    if (!Object.keys(this.settings).length) return null;
    const marks = this.marks(page);
    const key = JSON.stringify([page.w, page.h, marks]);
    const known = this.made.get(page.id);
    if (known?.key === key) return known.engine;
    const engine = new Engine();
    const { source: _, ...bare } = page;
    engine.transact(() => {
      engine.writeNode({ ...bare, background: CLEAR });
      addMarks(engine, page.id, marks);
    });
    this.made.set(page.id, { key, engine });
    return engine;
  }
}
