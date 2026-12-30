import type { Node } from "@arture/schema";
import type { Engine } from "./engine";
import { AI, LOCAL } from "./history";

// one request: what each layer touched since was before it, null for one that was not there
export interface Step {
  id: string;
  before: Record<string, Node | null>;
}

const KEPT = 20;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// takes requests back when the undo stack is gone, as it is after a reload. only the first
// old value of a touched layer is kept: writes are whole keys on flat nodes, so that is enough
export class Journal {
  steps: Step[] = [];
  onChange: () => void = () => {};
  private last: Map<string, Node>;

  constructor(private engine: Engine) {
    const { store, ydoc, history } = engine;
    this.last = new Map([...store.all()].map((n) => [n.id, n]));
    let ours = false;
    ydoc.on("beforeObserverCalls", ({ origin }: { origin: unknown }) => {
      ours = origin === LOCAL || origin === AI || origin === history.manager;
    });
    store.subscribe((changed) => {
      const before = this.steps.at(-1)?.before;
      let fresh = false;
      for (const id of changed) {
        if (ours && before && !(id in before)) {
          before[id] = this.last.get(id) ?? null;
          fresh = true;
        }
        const now = store.get(id);
        if (now) this.last.set(id, now);
        else this.last.delete(id);
      }
      if (fresh) this.onChange();
    });
    this.begin();
  }

  // steps kept from an earlier visit; what was touched since belongs to the newest of them
  load(kept: Step[]) {
    const [early, ...rest] = this.steps;
    const newest = kept.at(-1);
    if (!early || !newest) return;
    const joined = { ...newest, before: { ...early.before, ...newest.before } };
    this.steps = [...kept.slice(0, -1), joined, ...rest].slice(-KEPT);
    this.onChange();
  }

  // a request is about to be sent; its message has no id yet
  begin() {
    this.steps = [...this.steps, { id: "", before: {} }].slice(-KEPT);
  }

  name(id: string) {
    const step = this.steps.at(-1);
    if (!step) return;
    step.id = id;
    this.onChange();
  }

  canRestore(id: string) {
    const at = this.at(id);
    return at >= 0 && this.differs(this.before(at));
  }

  restore(id: string) {
    const at = this.at(id);
    if (at < 0) return;
    const before = this.before(at);
    this.engine.history.endGroup();
    this.engine.transact(() => putBack(this.engine, before));
    this.cut(at);
  }

  // drops the requests that undoing has already taken back
  settle() {
    const at = this.steps.findIndex((_, i) => !this.differs(this.before(i)));
    if (at >= 0) this.cut(at);
  }

  private cut(at: number) {
    this.steps = this.steps.slice(0, at);
    if (!at) this.begin();
    this.onChange();
  }

  private at(id: string) {
    return id ? this.steps.findIndex((s) => s.id === id) : -1;
  }

  // the oldest value wins
  private before(at: number): Step["before"] {
    return Object.assign(
      {},
      ...this.steps
        .slice(at)
        .map((s) => s.before)
        .reverse(),
    );
  }

  private differs(before: Step["before"]) {
    const { store } = this.engine;
    return Object.entries(before).some(([id, was]) => {
      const now = store.get(id);
      if (!was || !now) return !!was !== !!now && (!was?.parentId || has(was.parentId));
      return !same(patchTo(now, was), {});
    });
    function has(parent: string) {
      return store.has(parent) || !!before[parent];
    }
  }
}

function patchTo(now: Node, was: Node) {
  const a = now as unknown as Record<string, unknown>;
  const b = was as unknown as Record<string, unknown>;
  const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])];
  return Object.fromEntries(keys.filter((k) => !same(a[k], b[k])).map((k) => [k, b[k] ?? null]));
}

// a layer whose old place is gone, or that others have put something in, is left alone
function putBack(engine: Engine, before: Step["before"]) {
  const { store } = engine;
  const seen = new Set<string>();
  const place = (id: string) => {
    const was = before[id];
    if (!was || seen.has(id)) return;
    seen.add(id);
    const { parentId } = was;
    if (parentId) {
      place(parentId);
      if (!store.has(parentId) || store.isAncestor(id, parentId)) return;
    }
    const now = store.get(id);
    if (now) engine.patchNode(id, patchTo(now, was));
    else engine.writeNode(was);
  };
  for (const id of Object.keys(before)) place(id);
  for (const [id, was] of Object.entries(before)) {
    const now = store.get(id);
    if (was || !now || store.descendants(id).some((d) => before[d] !== null)) continue;
    if (now.type !== "page" || store.pages().length > 1) engine.removeNode(id);
  }
}
