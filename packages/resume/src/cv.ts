import * as Y from "yjs";
import {
  Entry,
  Group,
  LOOK,
  Look,
  newSection,
  Person,
  type PersonField,
  Resume,
  Section,
} from "./model";

export const LOCAL = "resume";
export const FIELD = "resume";
// a section, or something in one: what the form and the page point at
export type Ref = { section: string; item?: string };

// a resume in a shared document: every change goes through here and is one step back
export class Cv {
  readonly history: Y.UndoManager;
  private root: Y.Map<unknown>;
  private sections: Y.Array<Y.Map<unknown>>;
  private memo: Resume | undefined;
  private last: string | undefined;

  constructor(readonly doc: Y.Doc) {
    this.root = doc.getMap(FIELD);
    this.sections = doc.getArray(`${FIELD}:sections`);
    this.history = new Y.UndoManager([this.root, this.sections], {
      trackedOrigins: new Set([LOCAL]),
      captureTimeout: 0,
    });
    this.history.on("stack-item-popped", () => {
      this.last = undefined;
    });
    const stale = () => {
      this.memo = undefined;
    };
    this.root.observe(stale);
    this.sections.observeDeep(stale);
  }

  onChange(l: () => void) {
    this.doc.on("update", l);
    return () => this.doc.off("update", l);
  }

  // as it stands. what another version wrote and this one cannot read is left out, not thrown away
  get value(): Resume {
    this.memo ??= {
      person: Person.catch(Person.parse({})).parse(this.root.get("person") ?? {}),
      look: Look.catch(LOOK).parse({ ...LOOK, ...(this.root.get("look") as object) }),
      sections: this.sections.toArray().flatMap((s) => {
        const r = Section.safeParse(s.toJSON());
        return r.success ? [r.data] : [];
      }),
    };
    return this.memo;
  }
  // what a job asks for, kept beside it to be read next to it. never on the page
  get job() {
    const job = this.root.get("job");
    return typeof job === "string" ? job : "";
  }
  setJob(text: string) {
    this.edit(() => this.root.set("job", text.slice(0, 20_000)), "job");
  }
  get empty() {
    const { person, sections } = this.value;
    return !person.name && !sections.length;
  }

  // edits in a row that go by the same name are one step, like the letters of a word
  edit<T>(fn: () => T, as?: string): T {
    const joins = as !== undefined && as === this.last;
    this.history.captureTimeout = joins ? Number.POSITIVE_INFINITY : 0;
    this.last = as;
    return this.doc.transact(fn, LOCAL);
  }

  setPerson(patch: Partial<Record<PersonField, string>>, as?: string) {
    this.edit(() => this.root.set("person", { ...this.value.person, ...patch }), as);
  }
  setLook(patch: Partial<Look>, as?: string) {
    this.edit(() => this.root.set("look", { ...this.value.look, ...patch }), as);
  }

  // all of it in place of what was there; the look stays unless there is another one
  replace(next: Resume, keepLook = false) {
    this.edit(() => {
      this.root.set("person", next.person);
      if (!keepLook) this.root.set("look", next.look);
      this.sections.delete(0, this.sections.length);
      this.sections.push(next.sections.map(kept));
    });
  }

  addSection(kind: string, from: Partial<Section> = {}, at = this.sections.length) {
    const s = newSection(kind, from);
    this.edit(() => this.sections.insert(at, [kept(s)]));
    return s.id;
  }
  setSection(id: string, patch: Partial<Omit<Section, "id" | "entries" | "groups">>, as?: string) {
    const s = this.sections.toArray().find((x) => x.get("id") === id);
    if (!s) return;
    this.edit(() => {
      for (const [k, v] of Object.entries(patch)) s.set(k, v);
    }, as);
  }
  dropSection(id: string) {
    const at = this.at(id);
    if (at >= 0) this.edit(() => this.sections.delete(at));
  }
  // to its place among the others, from zero
  moveSection(id: string, to: number) {
    const at = this.at(id);
    if (at < 0 || at === to || to < 0 || to >= this.sections.length) return;
    this.edit(() => {
      const s = this.sections.get(at).clone();
      this.sections.delete(at);
      this.sections.insert(to, [s]);
    });
  }
  private at = (id: string) => this.sections.toArray().findIndex((s) => s.get("id") === id);

  private list(section: string) {
    const s = this.sections.toArray().find((x) => x.get("id") === section);
    return s?.get(s.get("shape") === "groups" ? "groups" : "entries") as
      | Y.Array<unknown>
      | undefined;
  }
  addItem(section: string, item: Entry | Group, at?: number) {
    const list = this.list(section);
    if (list) this.edit(() => list.insert(at ?? list.length, [item]));
  }
  setItem(ref: Required<Ref>, patch: Partial<Entry> | Partial<Group>, as?: string) {
    const list = this.list(ref.section);
    const at = itemAt(list, ref.item);
    if (!list || at < 0) return;
    this.edit(() => {
      const next = { ...(list.get(at) as object), ...patch };
      list.delete(at);
      list.insert(at, [next]);
    }, as);
  }
  dropItem(ref: Required<Ref>) {
    const list = this.list(ref.section);
    const at = itemAt(list, ref.item);
    if (at >= 0) this.edit(() => list!.delete(at));
  }
  moveItem(ref: Required<Ref>, to: number) {
    const list = this.list(ref.section);
    const at = itemAt(list, ref.item);
    if (!list || at < 0 || at === to || to < 0 || to >= list.length) return;
    this.edit(() => {
      const item = list.get(at);
      list.delete(at);
      list.insert(to, [item]);
    });
  }
}

const itemAt = (list: Y.Array<unknown> | undefined, id: string) =>
  list?.toArray().findIndex((x) => (x as { id?: string }).id === id) ?? -1;

function kept({ entries, groups, ...rest }: Section) {
  const y = new Y.Map<unknown>(Object.entries(rest));
  y.set("entries", Y.Array.from(entries));
  y.set("groups", Y.Array.from(groups));
  return y;
}

// a file, a sample or what a model wrote, made whole
export const readResume = (input: unknown) => Resume.safeParse(input);
export { Entry, Group };
