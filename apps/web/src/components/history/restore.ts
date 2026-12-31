import * as Y from "yjs";

export function read(state: Uint8Array) {
  const doc = new Y.Doc();
  Y.applyUpdate(doc, state);
  return doc;
}

// one count of all changes a file has seen
export const clockOf = (doc: Y.Doc) =>
  [...Y.decodeStateVector(Y.encodeStateVector(doc)).values()].reduce((all, n) => all + n, 0);

const said = (v: unknown) => JSON.stringify(v instanceof Y.AbstractType ? v.toJSON() : v);
const copy = (v: unknown) => (v instanceof Y.AbstractType ? v.clone() : v);

// only what differs is written, so what nobody touched since keeps its identity
function match(now: unknown, was: unknown) {
  if (said(now) === said(was)) return;
  if (now instanceof Y.Map && was instanceof Y.Map) {
    for (const key of now.keys()) if (!was.has(key)) now.delete(key);
    was.forEach((v, key) => {
      const here = now.get(key);
      if (here instanceof Y.Map && v instanceof Y.Map) match(here, v);
      else if (said(here) !== said(v)) now.set(key, copy(v));
    });
  } else if (now instanceof Y.Array && was instanceof Y.Array) {
    now.delete(0, now.length);
    now.push(was.toArray().map(copy));
  } else if (now instanceof Y.Text && was instanceof Y.Text) {
    now.delete(0, now.length);
    now.applyDelta(was.toDelta());
  }
}

// makes a file say what it said then. it is an edit like any other, so undo takes it back
export function bringBack(now: Y.Doc, was: Y.Doc, origin: unknown) {
  now.transact(() => {
    for (const [name, type] of now.share) {
      // the shapes of the old one are known by those of the new
      const Shape = type.constructor as typeof Y.Map;
      if (type.constructor !== Y.AbstractType) match(type, was.get(name, Shape));
    }
  }, origin);
}
